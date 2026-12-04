<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application structure
- Keep each workspace section in a separate TanStack leaf route with route-owned metadata; the root owns the shared control-room shell.
- Keep sample factory records and browser-safe export helpers in `src/lib/factory`, and session-only demo mutations in the shared FactoryProvider so navigation preserves demo edits.
- Keep external camera processing disconnected until a real bridge is configured; never represent sample images or simulated tests as real camera connectivity.
- Define industrial visual roles in `src/styles.css` and use semantic tokens throughout feature components.
- Live tiles try the authenticated MJPEG relay `/api/camera-live/$id` first and fall back to snapshot polling; the server cannot transcode RTSP/H.264, so smooth video needs the device sub stream set to MJPEG or an external go2rtc bridge.
- go2rtc cameras use ONVIF RTSP discovery and the authenticated `/api/camera-bridge/$id/$` HLS/JPEG relay; keep camera and bridge passwords server-side and never expose their RTSP source URLs to the browser.
- IP camera snapshots fall back to ONVIF GetSnapshotUri when the brand path 404s, because many generic IPCs speak only ONVIF.
- Adapt real bridge integrations through the typed `FactoryService` boundary and detection event contract rather than mixing processing logic into dashboard views.
- Saving or testing a Hikvision/HiFocus/CP Plus NVR runs `probeRecorder`, which tries the saved address, HTTPS, HTTP and ONVIF port 8000 and reads the camera count, so users only need IP + login; deleting an NVR also deletes its channel tiles.
