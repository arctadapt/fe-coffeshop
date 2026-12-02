# POS Foundation — Phase 01D (local QA only)

Open /pos on the loopback frontend with VITE_POS_QA_ENABLED=1 and VITE_API_URL pointing to a loopback backend /v1. This route fails closed on non-loopback hosts or without opt-in. Use only the disposable backend test DB and fixture accounts; follow backend docs/POS-FOUNDATION-V2.2.md. Do not enable POS on hosted builds or use production credentials. The current backend authorizes owner/head manager/store manager as temporary operator accounts, not a dedicated least-privilege shop account.

- Operator login, verified merchant selection, terminal registration, cashier/manager PIN enrollment, shift opening with actual opening cash.
- Current shift restored from the same tab session; no automatic takeover or re-login. The one-time terminal credential and bearer token are in tab-scoped sessionStorage only for this QA phase (not localStorage). They are vulnerable to script access; production needs a secure credential/session design. PIN and password are not persisted. Do not close the tab or log out while a shift is unresolved; separate authorized manager may recover it.
- Cash in/out persists the same idempotency key for an uncertain retry in the same tab. If connection fails, use the status check and resolve the pending cash movement before declaring closing.
- Blind declaration requires all five actual amounts; blank is never zero. Expected values come from the server after declaration, not a frontend calculation. Revisions are append-only on the backend. Reasons per nonzero difference and current revision plus cashier PIN are sent on final close.
- Manager recovery currently requires a verified shift UUID and separate manager login; list/discovery API is absent. Omit actual entirely when not known; do not invent zeros. Backend enforces separation and approval.
- Closing summary is displayed from the server response; historical snapshot retrieval is not exposed yet.
- Payment, order attribution, handover, printer, daily closing and production migrations are intentionally not implemented. No kitchen dashboard.

Browser fixture QA: set VITE_POS_QA_ENABLED=1 together with the loopback fixture variables in .github/workflows/qa.yml, build, then npm run test:e2e. The fixture test covers login, registration, opening, same-tab reload, declaration, discrepancy reason, PIN closing and narrow viewport. This is not end-to-end evidence against a real backend; run both repositories' QA before merging.
