import { createFileRoute } from "@tanstack/react-router";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { deviceBaseUrl, deviceFetch } from "@/lib/factory/device.server";
import { bridgeStreamName, relayHlsPlaylist } from "@/lib/factory/bridge";

const fail = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
async function authenticate(request: Request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (token.split(".").length !== 3) return { error: fail(401, "Sign in required") };
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "";
  const supabase = createClient<Database>(process.env["SUPABASE_URL"] ?? "", key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      headers.set("Authorization", `Bearer ${token}`);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data: claims } = await supabase.auth.getClaims(token);
  const userId = claims?.claims.sub;
  if (!userId) return { error: fail(401, "Sign in required") };
  const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!isAdmin) return { error: fail(403, "Administrator permission required") };
  return { supabase };
}

async function upstreamFor(supabase: SupabaseClient<Database>, cameraId: string, bridgeId: string, file: string, search: URLSearchParams) {
  const [{ data: camera }, { data: bridge }] = await Promise.all([
    supabase.from("cameras").select("id").eq("id", cameraId).single(),
    supabase.from("nvrs").select("*").eq("id", bridgeId).eq("kind", "go2rtc").single(),
  ]);
  if (!camera || !bridge) return { error: fail(404, "Camera bridge not found") };
  const base = deviceBaseUrl(bridge.base_url);
  const target = new URLSearchParams();
  let path = "";
  if (file === "stream.m3u8" || file === "frame.jpeg") {
    path = file === "stream.m3u8" ? "/api/stream.m3u8" : "/api/frame.jpeg";
    target.set("src", bridgeStreamName(cameraId));
  } else {
    path = `/api/hls/${file}`;
    const id = search.get("id") ?? "";
    if (!/^[A-Za-z0-9_-]{1,200}$/.test(id)) return { error: fail(400, "Invalid video session") };
    target.set("id", id);
  }
  return { response: await deviceFetch(`${base}${path}?${target}`, bridge.username, bridge.password, 20000) };
}

/** Admin-only HLS and JPEG relay for a go2rtc bridge; credentials never reach the browser. */
export const Route = createFileRoute("/api/camera-bridge/$id/$")({
  server: { handlers: { GET: async ({ request, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) return fail(400, "Invalid camera");
    const match = /^([0-9a-f-]{36})\/(stream\.m3u8|playlist\.m3u8|segment\.ts|init\.mp4|segment\.m4s|frame\.jpeg)$/i.exec(params._splat ?? "");
    if (!match) return fail(404, "Video file not found");
    const bridgeId = match[1]!;
    const file = match[2]!.toLowerCase();
    const auth = await authenticate(request);
    if (auth.error) return auth.error;
    try {
      const result = await upstreamFor(auth.supabase, params.id, bridgeId, file, new URL(request.url).searchParams);
      if (result.error) return result.error;
      const upstream = result.response;
      const type = upstream.headers.get("content-type") ?? "application/octet-stream";
      if (!upstream.ok) {
        await upstream.body?.cancel();
        return fail(502, upstream.status === 401 ? "Bridge login failed" : `Bridge returned HTTP ${upstream.status}`);
      }
      if (file === "stream.m3u8" || file === "playlist.m3u8") {
        const playlist = relayHlsPlaylist(await upstream.text(), params.id, bridgeId);
        return new Response(playlist, { headers: { "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "no-store" } });
      }
      return new Response(upstream.body, { headers: { "Content-Type": type, "Cache-Control": "no-store" } });
    } catch {
      return fail(504, "Bridge did not answer");
    }
  } } },
});
