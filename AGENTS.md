# Architecture
- Use vite-plugin-pwa generateSW for offline support with one guarded registration wrapper; previews, development, OAuth and authenticated API responses must not be cached or registered because stale shells and clinical data create safety risks.
- Keep the install manifest in public/manifest.json and derive app icons from the shared brand asset so web and Apple installation stay consistent.
- Use hospital-scoped RLS and audit triggers for post-discharge care tables; derive tenant and patient fields from parent records to prevent cross-hospital writes.
- Care plan items are created only by hospital admins in the admin patient page; invite redemption creates the plan via the service-role-only `create_care_plan_from_invite` function so tenant fields come from the invite, never the client.
- Save prescribed items and schedules with the invoker-rights atomic RPC, so failure cannot leave partially written prescriptions and RLS remains enforced.
- Care schedules are deactivated (`is_active = false`), never deleted, to preserve log history.
