import { isPlayableStreamUrl } from "./data";
import { createServerFn } from "@tanstack/react-start";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { deviceBaseUrl, deviceFetch, go2rtcRequest, probeRecorder, imageAsDataUrl, onvifSnapshotUrl, onvifSnapshotAnyPort, onvifStreamUrl, snapshotPath } from "./device.server";
import { bridgeCameraUrls, bridgeStreamName, nvrRtspSource, parseBridgeCameraUrl, rtspSourceUrl } from "./bridge";

type Client = SupabaseClient<Database>;
async function requireAdmin(supabase: Client, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("Administrator permission required");
}
const cameraInput = z.object({
  id: z.string().uuid().optional(),
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(1).max(100),
  zone: z.string().trim().min(1).max(100),
  nvrId: z.string().uuid().nullable(),
  streamUrl: z.string().trim().max(2000).refine((value) => !value || isPlayableStreamUrl(value), "The stream address must be a video link ending in .m3u8. Leave it empty to view the camera with its IP and login."),
  snapshotUrl: z.string().trim().max(2000),
  aiEnabled: z.boolean(),
  brand: z.enum(["hikvision", "hifocus", "cpplus", "frigate", "go2rtc", "generic"]).default("hikvision"),
  ipAddress: z.string().trim().max(300).default(""),
  username: z.string().trim().max(150).default(""),
  password: z.string().max(500).optional(),
  channel: z.number().int().min(1).max(256).nullable().default(null),
});
const nvrInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(100),
  kind: z.enum(["hikvision", "hifocus", "cpplus", "frigate", "go2rtc", "generic"]),
  baseUrl: z.string().url().max(2000),
  username: z.string().trim().max(150),
  password: z.string().max(500).optional(),
  channels: z.number().int().min(1).max(256).default(8),
});

async function loadCameraSnapshot(supabase: Client, cameraId: string) {
  const { data: camera, error } = await supabase.from("cameras").select("*").eq("id", cameraId).single();
  if (error || !camera) throw new Error("Camera not found");
  const bridgeSource = camera.snapshot_url ? parseBridgeCameraUrl(camera.snapshot_url) : null;
  if (bridgeSource?.cameraId === camera.id) {
    const { data: bridge } = await supabase.from("nvrs").select("*").eq("id", bridgeSource.bridgeId).eq("kind", "go2rtc").single();
    if (!bridge) throw new Error("The camera's go2rtc bridge is not configured");
    return imageAsDataUrl(await go2rtcRequest(bridge.base_url, bridge.username, bridge.password, "/api/frame.jpeg", new URLSearchParams({ src: bridgeStreamName(camera.id) })));
  }
  if (camera.nvr_id && camera.channel) {
    const { data: nvr } = await supabase.from("nvrs").select("*").eq("id", camera.nvr_id).single();
    const path = nvr ? snapshotPath(nvr.kind, camera.channel) : null;
    if (nvr && path) {
      const base = deviceBaseUrl(nvr.base_url);
      const response = await deviceFetch(`${base}${path}`, nvr.username, nvr.password, 10000).catch(() => null);
      if (response?.ok && (response.headers.get("content-type") ?? "").startsWith("image/")) return imageAsDataUrl(response);
      await response?.body?.cancel();
      // Many recorders refuse the brand picture address; use the standard ONVIF picture for this channel instead.
      return imageAsDataUrl(await deviceFetch(await onvifSnapshotAnyPort(base, nvr.username, nvr.password, camera.channel), nvr.username, nvr.password, 10000));
    }
  }
  if (camera.ip_address) {
    const base = deviceBaseUrl(camera.ip_address);
    const path = snapshotPath(camera.brand, 1);
    if (path) {
      const response = await deviceFetch(`${base}${path}`, camera.username, camera.password, 10000);
      if (response.ok && (response.headers.get("content-type") ?? "").startsWith("image/")) return imageAsDataUrl(response);
      await response.body?.cancel();
    }
    // Brand address missing or refused on this model: fall back to the standard ONVIF picture address.
    return imageAsDataUrl(await deviceFetch(await onvifSnapshotUrl(base, camera.username, camera.password), camera.username, camera.password, 10000));
  }
  if (camera.snapshot_url) return imageAsDataUrl(await fetch(camera.snapshot_url, { signal: AbortSignal.timeout(10000) }));
  throw new Error("Add the camera IP and login, an NVR channel, or a snapshot URL");
}

export const getCameraSnapshot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    try {
      return { image: await loadCameraSnapshot(context.supabase, data.id), error: "" };
    } catch (caught) {
      const message = caught instanceof Error && caught.name === "TimeoutError"
        ? "Camera did not answer. Its address must be reachable from the internet (public IP / DDNS + port forwarding)."
        : caught instanceof Error ? caught.message : "Camera unreachable";
      return { image: "", error: message };
    }
  });

export const getFactoryData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context.supabase, context.userId);
    const [cameras, nvrs, workers, vehicles, materials, events] = await Promise.all([
      context.supabase.from("cameras").select("id,code,name,zone,nvr_id,stream_url,snapshot_url,ai_enabled,status,brand,ip_address,username,channel,created_at").order("created_at"),
      context.supabase
        .from("nvrs")
        .select("id,name,kind,base_url,username,channels,status,last_error,last_checked_at")
        .order("created_at"),
      context.supabase.from("workers").select("*").order("created_at"),
      context.supabase.from("vehicles").select("*").order("created_at"),
      context.supabase.from("material_events").select("*").order("occurred_at", { ascending: false }).limit(500),
      context.supabase.from("detection_events").select("*").order("occurred_at", { ascending: false }).limit(500),
    ]);
    const settings = await context.supabase.from("system_settings").select("*").eq("id", 1).single();
    const failure = [cameras, nvrs, workers, vehicles, materials, events, settings].find((r) => r.error);
    if (failure?.error) throw new Error(failure.error.message);
    return {
      cameras: cameras.data ?? [],
      nvrs: nvrs.data ?? [],
      workers: workers.data ?? [],
      vehicles: vehicles.data ?? [],
      materials: materials.data ?? [],
      events: events.data ?? [],
      settings: settings.data,
    };
  });

export const saveCamera = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => cameraInput.parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const values = {
      code: data.code,
      name: data.name,
      zone: data.zone,
      nvr_id: data.nvrId,
      stream_url: data.streamUrl || null,
      snapshot_url: data.snapshotUrl || null,
      ai_enabled: data.aiEnabled,
      brand: data.brand,
      ip_address: data.ipAddress || null,
      username: data.username || null,
      channel: data.channel,
      updated_at: new Date().toISOString(),
      ...(data.password ? { password: data.password } : {}),
    };
    const result = data.id
      ? await context.supabase.from("cameras").update(values).eq("id", data.id).select().single()
      : await context.supabase.from("cameras").insert(values).select().single();
    if (result.error) throw new Error(result.error.message);
    return result.data;
  });

export const connectCameraBridge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ cameraId: z.string().uuid(), bridgeId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const [{ data: camera }, { data: bridge }] = await Promise.all([
      context.supabase.from("cameras").select("*").eq("id", data.cameraId).single(),
      context.supabase.from("nvrs").select("*").eq("id", data.bridgeId).eq("kind", "go2rtc").single(),
    ]);
    if (!camera) throw new Error("Camera not found");
    if (!bridge) throw new Error("Add a go2rtc bridge first");
    let source = "";
    if (camera.nvr_id && camera.channel) {
      const { data: recorder } = await context.supabase.from("nvrs").select("*").eq("id", camera.nvr_id).single();
      if (!recorder) throw new Error("The camera's NVR is not configured");
      source = nvrRtspSource(recorder.kind, deviceBaseUrl(recorder.base_url), camera.channel, recorder.username, recorder.password);
    } else if (camera.ip_address) {
      if (!camera.username) throw new Error("Save the camera username and password before connecting video");
      const base = deviceBaseUrl(camera.ip_address);
      const reported = await onvifStreamUrl(base, camera.username, camera.password);
      source = rtspSourceUrl(reported, base, camera.username, camera.password);
    } else {
      throw new Error("The camera needs an IP address or NVR channel");
    }
    const name = bridgeStreamName(camera.id);
    const registration = await go2rtcRequest(bridge.base_url, bridge.username, bridge.password, "/api/streams", new URLSearchParams({ src: source, name }), "PUT");
    if (!registration.ok) {
      await registration.body?.cancel();
      throw new Error(registration.status === 401 ? "go2rtc login failed. Check the bridge username and password." : `go2rtc returned HTTP ${registration.status}`);
    }
    await registration.body?.cancel();
    const urls = bridgeCameraUrls(camera.id, bridge.id);
    const { error: saveError } = await context.supabase.from("cameras").update({
      stream_url: urls.streamUrl,
      snapshot_url: urls.snapshotUrl,
      updated_at: new Date().toISOString(),
    }).eq("id", camera.id);
    if (saveError) throw new Error(saveError.message);
    await context.supabase.from("nvrs").update({ status: "Online", last_error: null, last_checked_at: new Date().toISOString() }).eq("id", bridge.id);
    let online = false;
    try {
      const probe = await go2rtcRequest(bridge.base_url, bridge.username, bridge.password, "/api/streams", new URLSearchParams({ src: name, video: "h264,h265" }));
      online = probe.ok;
      await probe.body?.cancel();
    } catch {
      online = false;
    }
    await context.supabase.from("cameras").update({ status: online ? (camera.ai_enabled ? "AI Active" : "Online") : "Offline" }).eq("id", camera.id);
    return {
      online,
      message: online
        ? `${camera.name} video is connected through go2rtc`
        : "Bridge settings saved, but the camera video did not start. Check camera port 554 from the bridge PC and the saved camera login.",
    };
  });

export const deleteCamera = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("cameras").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveNvr = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => nvrInput.parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const values: Database["public"]["Tables"]["nvrs"]["Insert"] = {
      name: data.name,
      kind: data.kind,
      base_url: deviceBaseUrl(data.baseUrl),
      channels: data.channels,
      username: data.username || null,
      status: "Untested",
      last_error: null,
    };
    if (data.password) values.password = data.password;
    const result = data.id
      ? await context.supabase.from("nvrs").update(values).eq("id", data.id).select("id").single()
      : await context.supabase.from("nvrs").insert(values).select("id").single();
    if (result.error) throw new Error(result.error.message);
    const { data: nvr } = await context.supabase.from("nvrs").select("*").eq("id", result.data.id).single();
    if (!nvr) return { id: result.data.id, added: 0, channels: data.channels };
    const hardwareRecorder = nvr.kind === "hikvision" || nvr.kind === "hifocus" || nvr.kind === "cpplus";
    // With only the IP and login, find the address that works (HTTP, HTTPS or ONVIF port 8000) and the real camera count.
    const probe = hardwareRecorder ? await probeRecorder(nvr.kind, nvr.base_url, nvr.username, nvr.password) : null;
    if (probe) {
      await context.supabase.from("nvrs").update({
        ...(probe.base && probe.base !== nvr.base_url ? { base_url: probe.base } : {}),
        ...(probe.channels ? { channels: probe.channels } : {}),
        status: probe.online ? "Online" : "Offline",
        last_error: probe.online ? null : probe.message,
        last_checked_at: new Date().toISOString(),
      }).eq("id", nvr.id);
    }
    const channels = hardwareRecorder ? (probe?.channels ?? data.channels) : 0;
    const { data: existing } = await context.supabase.from("cameras").select("channel").eq("nvr_id", nvr.id);
    const have = new Set((existing ?? []).map((row) => row.channel));
    const prefix = nvr.id.slice(0, 4).toUpperCase();
    const rows = Array.from({ length: channels }, (_, index) => index + 1).filter((ch) => !have.has(ch)).map((ch) => ({
      code: `${prefix}-CH${String(ch).padStart(2, "0")}`,
      name: `${nvr.name} · Channel ${ch}`,
      zone: nvr.name,
      nvr_id: nvr.id,
      channel: ch,
      brand: nvr.kind,
      ai_enabled: true,
    }));
    if (rows.length) {
      const inserted = await context.supabase.from("cameras").insert(rows);
      if (inserted.error) throw new Error(inserted.error.message);
    }
    return { id: nvr.id, added: rows.length, channels, online: probe?.online ?? null, message: probe?.message ?? "" };
  });

export const testNvrConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { data: nvr, error } = await context.supabase.from("nvrs").select("*").eq("id", data.id).single();
    if (error || !nvr) throw new Error("NVR not found");
    if (nvr.kind === "hikvision" || nvr.kind === "hifocus" || nvr.kind === "cpplus") {
      const probe = await probeRecorder(nvr.kind, nvr.base_url, nvr.username, nvr.password);
      await context.supabase.from("nvrs").update({
        ...(probe.base && probe.base !== nvr.base_url ? { base_url: probe.base } : {}),
        status: probe.online ? "Online" : "Offline",
        last_error: probe.online ? null : probe.message,
        last_checked_at: new Date().toISOString(),
      }).eq("id", nvr.id);
      return { online: probe.online, message: probe.channels && probe.online ? `${probe.message} · ${probe.channels} cameras` : probe.message };
    }
    const path = nvr.kind === "frigate"
      ? "/api/version"
      : nvr.kind === "go2rtc"
        ? "/api"
        : nvr.kind === "hikvision" || nvr.kind === "hifocus"
          ? "/ISAPI/System/deviceInfo"
          : nvr.kind === "cpplus"
            ? "/cgi-bin/magicBox.cgi?action=getSystemInfo"
            : "/";
    let online = false;
    let message = "Connection failed";
    try {
      const response = await deviceFetch(`${deviceBaseUrl(nvr.base_url)}${path}`, nvr.username, nvr.password);
      online = response.ok;
      message = response.ok
        ? `Connected successfully (HTTP ${response.status})`
        : response.status === 401
          ? "Login failed. Check the NVR username and password."
          : `NVR returned HTTP ${response.status}`;
    } catch (caught) {
      message = caught instanceof Error && caught.name === "TimeoutError"
        ? "Connection timed out. Check the address, VPN, firewall, and remote access."
        : "NVR is unreachable. Use a public IP or DDNS address with the HTTP port forwarded on your router.";
    }
    await context.supabase.from("nvrs").update({
      status: online ? "Online" : "Offline",
      last_error: online ? null : message,
      last_checked_at: new Date().toISOString(),
    }).eq("id", nvr.id);
    return { online, message };
  });

export const deleteNvr = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    // The recorder's channel tiles cannot show anything without it, so remove them too.
    await context.supabase.from("cameras").delete().eq("nvr_id", data.id);
    const { error } = await context.supabase.from("nvrs").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveWorker = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    code: z.string().trim().min(1).max(30),
    name: z.string().trim().min(1).max(120),
    role: z.string().trim().min(1).max(120),
    shift: z.string().trim().min(1).max(80),
    photo: z.string().max(1500000),
  }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { data: worker, error } = await context.supabase.from("workers").insert({
      worker_code: data.code,
      name: data.name,
      role: data.role,
      shift: data.shift,
      reference_photo: data.photo || null,
    }).select().single();
    if (error) throw new Error(error.message);
    return worker;
  });

export const assignPersonEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ eventId: z.string().uuid(), workerId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("detection_events").update({ worker_id: data.workerId }).eq("id", data.eventId).eq("type", "person");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveVehicle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    plate: z.string().trim().min(3).max(30),
    type: z.string().trim().min(1).max(80),
    vendor: z.string().trim().min(1).max(120),
    purpose: z.string().trim().min(1).max(160),
  }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { data: vehicle, error } = await context.supabase.from("vehicles").upsert({
      plate: data.plate.toUpperCase(),
      type: data.type,
      vendor: data.vendor,
      purpose: data.purpose,
      status: "Registered",
    }, { onConflict: "plate" }).select().single();
    if (error) throw new Error(error.message);
    return vehicle;
  });

export const saveMaterialEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    batch: z.string().trim().min(2).max(50),
    material: z.string().trim().min(1).max(100),
    quantity: z.number().nonnegative().max(100000000),
    unit: z.string().trim().min(1).max(30),
    cameraId: z.string().uuid().nullable(),
    activity: z.string().trim().min(1).max(80),
    shift: z.enum(["Day", "Night"]),
  }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { data: event, error } = await context.supabase.from("material_events").insert({
      batch_code: data.batch,
      material: data.material,
      quantity: data.quantity,
      unit: data.unit,
      camera_id: data.cameraId,
      activity: data.activity,
      shift: data.shift,
    }).select().single();
    if (error) throw new Error(error.message);
    return event;
  });

export const saveSystemSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    recordingDestination: z.string().trim().min(1).max(80),
    recordingPath: z.string().trim().min(1).max(1000),
    retentionDays: z.union([z.literal(7), z.literal(14), z.literal(30), z.literal(60), z.literal(90)]),
    saveSnapshots: z.boolean(),
    keepLogs: z.boolean(),
    aiModel: z.literal("openai/gpt-6-astra"),
  }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("system_settings").update({
      recording_destination: data.recordingDestination,
      recording_path: data.recordingPath,
      retention_days: data.retentionDays,
      save_snapshots: data.saveSnapshots,
      keep_logs: data.keepLogs,
      ai_model: data.aiModel,
      updated_at: new Date().toISOString(),
    }).eq("id", 1);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const analysisSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "people_count", "vehicles", "materials", "alerts"],
  properties: {
    summary: { type: "string" },
    people_count: { type: "integer", minimum: 0 },
    vehicles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["plate", "vehicle_type", "confidence"],
        properties: {
          plate: { type: ["string", "null"] },
          vehicle_type: { type: "string" },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
      },
    },
    materials: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "quantity", "unit", "confidence"],
        properties: {
          name: { type: "string" },
          quantity: { type: "number", minimum: 0 },
          unit: { type: "string" },
          confidence: { type: "number", minimum: 0, maximum: 1 },
        },
      },
    },
    alerts: { type: "array", items: { type: "string" } },
  },
} as const;
const analyzeInput = z.object({
  cameraId: z.string().uuid(),
  image: z.string().max(12000000).optional(),
});
export type AiAnalysis = {
  summary: string;
  people_count: number;
  vehicles: { plate: string | null; vehicle_type: string; confidence: number }[];
  materials: { name: string; quantity: number; unit: string; confidence: number }[];
  alerts: string[];
};
export const analyzeCameraImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => analyzeInput.parse(input))
  .handler(async ({ data, context }): Promise<AiAnalysis> => {
    await requireAdmin(context.supabase, context.userId);
    const { data: camera, error } = await context.supabase.from("cameras").select("*").eq("id", data.cameraId).single();
    if (error || !camera) throw new Error("Camera not found");
    let image = data.image;
    if (!image) {
      image = await loadCameraSnapshot(context.supabase, camera.id);
    }
    try {
      const response = await generateResponse({
        model: "openai/gpt-6-astra",
        input: [{
          role: "user",
          content: [
            { type: "input_text", text: `Analyze this real factory camera image from ${camera.name}. Count only clearly visible people and materials. Read license plates only when legible; otherwise return null. Do not invent detections. Return concise operational alerts.` },
            { type: "input_image", image_url: image, detail: "high" },
          ],
        }],
        text: { format: { type: "json_schema", name: "factory_detection", schema: analysisSchema, strict: true } },
        max_output_tokens: 1600,
      });
      const output = response.output.flatMap((item) => item.type === "message" ? item.content : [])
        .map((item) => item.type === "output_text" ? item.text : "").join("");
      const analysis = JSON.parse(output) as AiAnalysis;
      const inserts: Database["public"]["Tables"]["detection_events"]["Insert"][] = [{
        camera_id: camera.id,
        type: "person",
        title: `${analysis.people_count} ${analysis.people_count === 1 ? "person" : "people"} detected`,
        details: analysis.summary,
        snapshot_url: camera.snapshot_url,
        payload: { people_count: analysis.people_count, alerts: analysis.alerts },
      }];
      for (const vehicle of analysis.vehicles) inserts.push({
        camera_id: camera.id,
        type: "vehicle",
        title: vehicle.plate ? `Vehicle ${vehicle.plate} detected` : "Vehicle detected",
        details: vehicle.vehicle_type,
        confidence: vehicle.confidence,
        snapshot_url: camera.snapshot_url,
        payload: { plate: vehicle.plate },
      });
      for (const material of analysis.materials) inserts.push({
        camera_id: camera.id,
        type: "material",
        title: `${material.quantity} ${material.unit} ${material.name}`,
        details: "AI visual count",
        confidence: material.confidence,
        snapshot_url: camera.snapshot_url,
        payload: { material: material.name, quantity: material.quantity, unit: material.unit },
      });
      const { error: insertError } = await context.supabase.from("detection_events").insert(inserts);
      if (insertError) throw new Error(insertError.message);
      await context.supabase.from("cameras").update({
        status: camera.ai_enabled ? "AI Active" : "Online",
        updated_at: new Date().toISOString(),
      }).eq("id", camera.id);
      return analysis;
    } catch (caught) {
      if (caught instanceof GatewayError) throw new Error(`AI analysis failed: ${caught.message}`);
      throw caught;
    }
  });
