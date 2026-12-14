# Test fixtures — fake data, never published

Fake services used only by the E2E tests (`npm run build:fixtures`, `tests/fixtures/*.spec.ts`).
Names say "exemplo", URLs use `example.org` (reserved, RFC 2606) and phone numbers are made up.
The build refuses `DATA_DIR` on Vercel, so these records can never reach the public site.
