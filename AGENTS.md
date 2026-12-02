# Architecture
- Use vite-plugin-pwa generateSW for offline support with one guarded registration wrapper; previews, development, OAuth and authenticated API responses must not be cached or registered because stale shells and clinical data create safety risks.
- Keep the install manifest in public/manifest.json and derive app icons from the shared brand asset so web and Apple installation stay consistent.
- Use hospital-scoped RLS and audit triggers for post-discharge care tables; derive tenant and patient fields from parent records to prevent cross-hospital writes.