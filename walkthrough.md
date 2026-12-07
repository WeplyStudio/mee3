# Security Summary

All 8 performance, accessibility, SEO, best-practice, and security improvements were applied across the portfolio web application (`jayss.id`), serverless API functions, Express backend, and Cloudflare Worker while preserving the exact existing visual layout and keeping the right-click / anti-copy protection script in place.

## Reviewed Files

| Layer | Files Reviewed & Updated | Focus Areas |
| :--- | :--- | :--- |
| Document & Meta | `index.html`, `src/data/seoConfig.ts` | Font preconnect/display-swap, mobile pinch-to-zoom (`maximum-scale` removed), preserved anti-copy script, canonical/meta alignment |
| Frontend Components | `src/App.tsx`, `src/components/MorphingMenu.tsx`, `src/components/BioPage.tsx`, `src/components/AboutMePage.tsx`, `src/components/ProjectsPage.tsx`, `src/components/ProjectDetailPage.tsx`, `src/components/StorePage.tsx`, `src/components/NotesPage.tsx`, `src/components/NusantaraGlobeSection.tsx`, `src/components/CurtainBlindsTransition.tsx`, `src/components/ShutterRevealImage.tsx`, `src/components/ProjectMockup.tsx`, `src/components/AnimatedHeroPhoto.tsx`, `src/components/AnimatedQuote.tsx`, `src/components/VideoStoryCarousel.tsx`, `src/components/AskTheCloud.tsx`, `src/components/ContactModal.tsx`, `src/components/ContactPage.tsx`, `src/components/Footer.tsx`, `src/components/NotFoundPage.tsx` | Safe DOM construction (`createElementNS`, `replaceChildren`), strict `http:`/`https:` and same-origin URL validation, `rel="noopener noreferrer"` on external tabs, explicit `width`/`height`/`decoding="async"` on images, button semantics (`type="button"`, `aria-label`, `aria-pressed`), decorative SVG hiding (`aria-hidden="true"`, `focusable="false"`), keyboard-accessible cards |
| Client Integrations | `src/utils/telegram.ts`, `src/lib/firebase.ts` | Removed embedded bot token, chat ID, and direct browser-to-Telegram failover; proxy contact messages exclusively through backend APIs |
| Server & Edge Backends | `server.ts`, `worker.js`, `api/contact.ts`, `api/ask-cloud.ts`, `.env.example` | Removed hardcoded Telegram and payment gateway credentials, added constant-time fail-closed `ADMIN_API_TOKEN` authorization on write endpoints, restricted CORS to allowlisted origins, validated stored URLs |

## Issues Resolved

| Area | Severity | Location | Fix Implemented |
| :--- | :--- | :--- | :--- |
| Embedded Credentials in Client Bundle | High | `src/utils/telegram.ts` | Removed hardcoded `FALLBACK_BOT_TOKEN`, `FALLBACK_CHAT_ID`, and direct browser requests to `api.telegram.org`. Messages now route solely through backend `/api/contact` proxy endpoints. |
| Hardcoded Server & Worker Secrets | High | `server.ts`, `worker.js`, `api/contact.ts` | Removed embedded Telegram bot token/chat ID and Wijayapay merchant code/API key defaults. Credentials now read strictly from environment variables (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `WIJAYAPAY_MERCHANT_CODE`, `WIJAYAPAY_API_KEY`) with graceful simulation/logging fallback when unconfigured. |
| Unauthenticated Write Endpoints | High | `server.ts`, `worker.js` | Added constant-time Bearer/`X-Admin-Token` authentication (`requireAdminAuth` using `crypto.timingSafeEqual` over SHA-256 digests in Node and constant-time byte XOR in the Worker) across `POST /api/projects`, `DELETE /api/projects/:id`, `POST /api/team`, `DELETE /api/team/:id`, and `POST /api/settings`, failing closed (`401`/`403`) when `ADMIN_API_TOKEN` is missing or mismatched. |
| Permissive Cross-Origin Access | Medium | `server.ts`, `worker.js`, `api/contact.ts`, `api/ask-cloud.ts` | Replaced `Access-Control-Allow-Origin: *` with explicit origin allowlisting (`https://jayss.id`, `https://www.jayss.id`, `http://localhost:3000`, `http://127.0.0.1:3000`, `APP_URL`, `ALLOWED_ORIGINS`, and trusted HTTPS deployment domains) plus `Vary: Origin`. |
| Unsafe External URL Schemes & Path Parsing | Medium | `src/components/StorePage.tsx`, `src/components/ProjectDetailPage.tsx`, `src/components/NotesPage.tsx`, `src/App.tsx`, `server.ts`, `worker.js` | Validated external URLs via `new URL(...)` to allow only `http:` and `https:` schemes (blocking `javascript:`, `data:`, and `vbscript:`), enforced strict relative-path checks (`startsWith('/') && !startsWith('//')`) before internal navigation or `history.pushState`, and sanitized URLs before persisting records. |
| Direct HTML String DOM Assignment | Medium | `src/components/NusantaraGlobeSection.tsx`, `src/components/CurtainBlindsTransition.tsx` | Replaced `.innerHTML = ...` assignments with SVG-namespaced `document.createElementNS('http://www.w3.org/2000/svg', 'circle')` nodes and `.replaceChildren(...)`. |
| Reverse Tabnabbing Risk | Low | `src/components/MorphingMenu.tsx`, `src/components/ContactModal.tsx`, `src/components/ContactPage.tsx`, `src/components/Footer.tsx` | Ensured external `target="_blank"` anchors consistently include `rel="noopener noreferrer"`. |
| Mobile Pinch-to-Zoom & Interactive Semantics | Low | `index.html`, `src/App.tsx`, `src/components/*.tsx` | Removed `maximum-scale=5.0` from viewport meta tag, converted clickable logo container to `<button type="button">`, added `type="button"`, `aria-label`, `aria-pressed`, keyboard handlers on cards, decorative SVG attributes, and explicit image dimensions for CLS/LCP optimization. |

## Safeguards Verified

| Control | Verification Notes |
| :--- | :--- |
| Parameterized Database Queries | All SQLite (`server.ts`) and D1 (`worker.js`) reads and writes bind user inputs via prepared statement placeholders (`?`). |
| Input Sanitization & Comment Moderation | Contact messages escape HTML entities before Telegram HTML formatting, and note comments pass both deterministic pattern rules and Gemini moderation plus per-IP rate limiting. |
| Anti-Copy Protection Preserved | Right-click context menu and copy/source-shortcut listener in `index.html` was kept intact per request while allowing mobile pinch-to-zoom. |
| Browser Storage Hygiene | Verified `localStorage` and `sessionStorage` hold only non-sensitive UI state (comment likes, draft checkout/cart state) and never store admin tokens or session secrets. |
| Dependency Hygiene | Inspected `package.json`: current runtime dependencies (`react` 19, `vite` 6, `express` 4.21, `@google/genai`, `firebase`, `sql.js`) include zero `dangerouslySetInnerHTML`, `eval`, or deprecated blocking CSS `@import` stylesheets in active bundles. |

---

## PoC Verification

### 1. Admin Write Route Authorization (`server.ts` & `worker.js`)

**Before:** Any unauthenticated caller could overwrite or delete portfolio projects, team members, or site settings:
```http
POST /api/projects HTTP/1.1
Content-Type: application/json
{"id":"test","title":"Injected"}
-> 200 OK {"ok":true}
```

**After:** Requests without a valid `ADMIN_API_TOKEN` fail closed before touching SQLite/D1:
- With `ADMIN_API_TOKEN` unset on the server -> `401 Unauthorized` (`{"ok":false,"error":"Unauthorized: admin endpoint not configured."}`)
- Missing `Authorization: Bearer <token>` / `X-Admin-Token` -> `401 Unauthorized`
- Mismatched token -> `403 Forbidden` (verified using `crypto.timingSafeEqual` over fixed-length SHA-256 digests)
- Matching `Authorization: Bearer <ADMIN_API_TOKEN>` -> `200 OK`

### 2. URL Scheme & Client Routing Validation (`StorePage.tsx`, `ProjectDetailPage.tsx`, `NotesPage.tsx`, `App.tsx`)

- **Malicious external URL payload:** `javascript:alert(document.domain)` or `data:text/html,<script>alert(1)</script>`
  - `normalizeExternalUrl('javascript:alert(1)')` in `StorePage.tsx` parses via `new URL(...)`, rejects non-`http:`/`https:` schemes, and returns `'#'`.
  - `ProjectDetailPage.tsx` checks `new URL(project.liveUrl)` and disables external linking for any unsupported scheme.
  - `server.ts` and `worker.js` pass `imageUrl`, `liveUrl`, and `avatar` through `sanitizeStoredUrl(...)` before storing to SQLite/D1.
- **Open redirect / protocol-relative path payload:** `//attacker.example/phish`
  - `App.tsx` (`parseLocationFromUrl` and navigation handler) and `NotesPage.tsx` (`p.linkHref`) reject paths starting with `//`, only accepting single-leading-slash same-origin paths.

### 3. Safe DOM Updates (`NusantaraGlobeSection.tsx`, `CurtainBlindsTransition.tsx`)

- **Before:** Route overlay nodes and transition hosts cleared/rendered markup via `.innerHTML`.
- **After:** `NusantaraGlobeSection.tsx` creates `<circle>` elements via `document.createElementNS('http://www.w3.org/2000/svg', 'circle')` with `.setAttribute(...)` and swaps nodes via `routeDotsGroup.replaceChildren(...fragment)`. `CurtainBlindsTransition.tsx` clears its host via `outgoingHost.replaceChildren()`. A workspace grep confirms zero remaining `innerHTML` or `dangerouslySetInnerHTML` occurrences across `src/`.

### 4. Client Secret Removal & CORS Restriction (`src/utils/telegram.ts`, `api/contact.ts`, `api/ask-cloud.ts`, `server.ts`, `worker.js`)

- **Client bundle check:** `src/utils/telegram.ts` no longer embeds Telegram bot tokens or chat IDs and no longer performs direct `fetch('https://api.telegram.org/...')` calls from the browser.
- **CORS preflight check:** Sending `Origin: https://untrusted.example` receives no `Access-Control-Allow-Origin` header; sending `Origin: https://jayss.id` reflects `Access-Control-Allow-Origin: https://jayss.id` alongside `Vary: Origin`.
