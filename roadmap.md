# FactoryGuard AI real-mode rollout
- [ ] Replace demo session state with authenticated Lovable Cloud persistence
- [ ] Add admin username/password login and protected workspaces
- [ ] Add Hikvision, HiFocus, CP Plus and bridge-based NVR connections, real camera streams, and persistent camera rename
- [ ] Add real Lovable AI snapshot detection and saved detection events
- [ ] Remove simulated metrics, alerts, playback, and sample records
- [ ] Add Kvid NextGen Tech attribution link
- [ ] Verify sign-in, CRUD, AI failure states, navigation, and production build

## Connection boundary
RTSP requires an NVR or Frigate/go2rtc bridge that exposes browser-safe HLS and reachable snapshots. No camera or NVR is claimed connected until its real connection test succeeds.
