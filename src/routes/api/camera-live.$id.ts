import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { deviceBaseUrl, deviceStream, mjpegPath } from "@/lib/factory/device.server";

const fail = (status: number, error: string) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** Signed-in admins only: relays the camera's continuous MJPEG video using the saved login. */
export const Route = createFileRoute("/api/camera-live/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        if (!/^[0-9a-f-]{36}$/i.test(params.id)) return fail(400, "Invalid camera");
        const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
        if (token.split(".").length !== 3) return fail(401, "Sign in required");
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? "";
        const supabase = createClient<Database>(process.env["SUPABASE_URL"] ?? "", key, {
          auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const headers = new Headers(init?.headers);
              if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
              headers.set("apikey", key);
              headers.set("Authorization", `Bearer ${token}`);
              return fetch(input, { ...init, headers });
            },
          },
        });
        const { data: claims } = await supabase.auth.getClaims(token);
        const userId = claims?.claims.sub;
        if (!userId) return fail(401, "Sign in required");
        const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
        if (!isAdmin) return fail(403, "Administrator permission required");

        const { data: camera } = await supabase.from("cameras").select("*").eq("id", params.id).single();
        if (!camera) return fail(404, "Camera not found");
        let target: { url: string; user: string | null; pass: string | null } | null = null;
        if (camera.nvr_id && camera.channel) {
          const { data: nvr } = await supabase.from("nvrs").select("*").eq("id", camera.nvr_id).single();
          const path = nvr ? mjpegPath(nvr.kind, camera.channel) : null;
          if (nvr && path) target = { url: `${deviceBaseUrl(nvr.base_url)}${path}`, user: nvr.username, pass: nvr.password };
        } else if (camera.ip_address) {
          const path = mjpegPath(camera.brand, 1);
          if (path) target = { url: `${deviceBaseUrl(camera.ip_address)}${path}`, user: camera.username, pass: camera.password };
        }
        if (!target) return fail(422, "This device type has no live video feed");

        try {
          const upstream = await deviceStream(target.url, target.user, target.pass, request.signal);
          const type = upstream.headers.get("content-type") ?? "";
          if (!upstream.ok || !upstream.body || !/multipart|image\/jpeg/i.test(type)) {
            await upstream.body?.cancel();
            return fail(502, upstream.status === 401 ? "Camera login failed" : `Camera video unavailable (HTTP ${upstream.status})`);
          }
          return new Response(upstream.body, {
            headers: { "Content-Type": type, "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
          });
        } catch {
          return fail(504, "Camera did not answer");
        }
      },
    },
  },
});
