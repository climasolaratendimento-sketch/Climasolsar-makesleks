# Security Summary

**Reviewed Files**: 14 (`server.ts`, `package.json`, `bun.lock`, `.env.example`, `index.html`, `vite.config.ts`, `src/utils/paymentUtils.ts`, `src/utils/whatsapp.ts`, `src/context/StoreConfigContext.tsx`, `src/context/CartContext.tsx`, `src/components/AdminSettingsModal.tsx`, `src/components/CheckoutModal.tsx`, `src/components/OrderTrackerModal.tsx`, `src/components/CartDrawer.tsx`)
**Issues Resolved**: 8

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Sensitive Files Reachable in Dev | `server.ts` | 1184–1336 | Requests to internal files such as `/data/orders.json`, `/server.ts`, and `/package.json` could be served by the development static middleware. | High | Fixed | Added `blockSensitivePathsMiddleware` at the start of `createApp()` returning `404` for `/data/*`, hidden dotfiles, config manifests, and path traversal sequences before any static or Vite handler runs. |
| Full CPF/CNPJ Stored on Disk | `server.ts` | 1775–1835 | Completed orders persisted full buyer CPF/CNPJ numbers inside `data/orders.json`. | High | Fixed | Kept full CPF/CNPJ strictly in request memory for payment gateway calls and persisted only `cpfCnpjMasked` and `cpfCnpjLast4` using atomic `0600` file writes. |
| Missing Brute-Force & Lockout Guards | `server.ts` | 1320–1965 | Admin login/claim and 4-digit order lookup lacked per-endpoint rate limits, consecutive failure lockouts, and exclusive file creation on first-run admin setup. | High | Fixed | Added `adminAuthRateLimiter` (8 req / 5 min) + 60s lockout after 5 wrong passcodes, `orderLookupRateLimiter` + 10-min per-order lockout after 5 wrong suffixes, minimum 8-character admin setup, and exclusive `wx` file creation. |
| Merchant Pix Key Exposed Publicly | `server.ts` | 1338–1356 | Public `/api/store-config` included the store owner's configured `pixKey` field. | Medium | Fixed | Stripped `pixKey` from `/api/store-config` (exposing only `pixConfigured: boolean`), reserving the key exclusively for authenticated `/api/admin/settings` and server-side BR Code generation. |
| Unvalidated Proxy Host in Redirect URLs | `server.ts` | 169–196 | Gateway callback URLs concatenated `x-forwarded-host` and `x-forwarded-proto` directly without format validation. | Medium | Fixed | Added `resolveTrustedOriginUrl` preferring `APP_URL` or strictly validating protocol (`http`/`https`) and host characters. |
| Missing Cross-Origin & Session Revocation Controls | `server.ts`, `src/components/AdminSettingsModal.tsx` | 1244–1294, 1968–1976 | Mutating API routes did not check `Origin`, and admin logout only cleared browser memory without revoking the token server-side. | Medium | Fixed | Added `validateSameOriginMutation` on `/api/*` mutations (`403` on mismatched `Origin`) and server-side token revocation via `jti` tracking on `POST /api/admin/logout`. |
| Missing Defense-in-Depth HTTP Headers | `server.ts` | 1300–1328 | Express fingerprint header was enabled and CSP, Permissions-Policy, COOP, HSTS, and `no-store` API cache headers were missing. | Medium | Fixed | Disabled `x-powered-by`, enabled `trust proxy`, set iframe-compatible CSP (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `Permissions-Policy`, `HSTS` on HTTPS, `Cache-Control: no-store, private` on `/api/*`, and a safe JSON error handler. |
| Unchecked Gateway Base64 QR Image | `src/components/CheckoutModal.tsx` | 305–313 | Gateway `pixQrBase64` was interpolated into a `data:image/png;base64` URI without verifying strict base64 characters. | Low | Fixed | Added strict `/^[A-Za-z0-9+/=\s]+$/` validation before assigning the image source. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Gateway Credentials | `server.ts`, `.env.example` | `GEMINI_API_KEY`, `MELHOR_ENVIO_TOKEN`, `FRENET_TOKEN`, `CORREIOS_TOKEN`, `MERCADO_PAGO_ACCESS_TOKEN`, `ASAAS_API_KEY`, and `ADMIN_PASSCODE` live strictly on the server via `process.env` and are never sent to the browser. |
| Server-Authoritative Pricing & Totals | `server.ts` | `POST /api/orders` ignores client prices and recalculates unit prices, Pix discounts, shipping, and order totals exclusively from server catalog data and verified freight quotes. |
| Safe Rendering & Dynamic Links | `src/utils/paymentUtils.ts`, `src/components/*.tsx` | React text bindings avoid raw HTML injection; external payment/boleto URLs pass through `safeExternalHttpsUrl` (`https:` only); WhatsApp URLs use encoded query strings with `rel="noopener noreferrer"`. |
| Dependencies (`bun audit`) | `package.json`, `bun.lock` | `bun audit` checked all 291 packages with 0 vulnerabilities found. |

## PoC Verification

### Sensitive File Exposure Before Static/Dev Middleware
#### Summary
| Field | Value |
|---|---|
| Issue Type | Internal Data & Source File Exposure |
| Impact | High |
| Affected File | `server.ts:1184-1242` |
| Test Scenario | `GET /data/orders.json`, `GET /server.ts`, `GET /package.json`, `GET /.env`, `GET /..%2Fserver.ts` |

#### How It Was Fixed
Added `blockSensitivePathsMiddleware` at the start of `createApp()` so any request targeting `/data`, `/server.ts`, config manifests, hidden dotfiles, or path traversal sequences is rejected immediately with HTTP `404`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `createApp()` before routes and Vite middleware | Enters `blockSensitivePathsMiddleware` |
| 2 | `server.ts:1194-1226` decodes path, rejects `..` / `%2e%2e` / `\0`, and checks `SENSITIVE_PATH_PREFIXES` | Matches blocked prefix |
| 3 | Responds with `res.status(404).type('text/plain').send('Not found')` | **Handled Safely (`404` verified live)** |

#### Conclusion
**Fix Verified** - Internal data files, server code, and configuration files return `404` and cannot be read through HTTP requests.

---

### Order Data Minimization & Lookup Lockout
#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive PII Persistence & Brute-Force Risk |
| Impact | High |
| Affected File | `server.ts:1775-1895` |
| Test Scenario | Create order via `POST /api/orders` with CPF `52998224725`, inspect `data/orders.json`, and query `/api/orders/lookup` with wrong vs matching `doc4` |

#### How It Was Fixed
Full CPF/CNPJ digits are kept only in request memory during payment creation; persisted orders store only `cpfCnpjMasked` and `cpfCnpjLast4`, and `/api/orders/lookup` enforces strict rate limiting plus a 10-minute lockout after 5 failed checks.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/orders` validates CPF/CNPJ via Mod-11 and passes digits in memory to `processGatewayPayment` | Payment processed |
| 2 | `server.ts:1776-1792` writes `cpfCnpjMasked` and `cpfCnpjLast4` atomically with `0o600` permissions | Full document absent from disk |
| 3 | `GET /api/orders/lookup` verifies `doc4` with `constantTimeEquals` and rejects wrong digits with `403` | **Handled Safely (`403` on wrong suffix, `200` on match)** |

#### Conclusion
**Fix Verified** - Customer full CPF/CNPJ numbers are never written to `data/orders.json`, and order lookups require a valid order code plus verified suffix or token under strict rate limits.

---

### Cross-Origin Mutation Blocking & Admin Access Guards
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Origin Request Forgery & Missing Auth Limits |
| Impact | High |
| Affected File | `server.ts:1244-1294, 1900-1985` |
| Test Scenario | `POST /api/orders` with header `Origin: https://evil.example` and unauthenticated `GET /api/admin/orders` |

#### How It Was Fixed
`validateSameOriginMutation` rejects state-changing `/api/*` requests whose `Origin` host does not match the app host, while `requireAdminAuth`, `adminAuthRateLimiter`, and `REVOKED_ADMIN_JTIS` enforce signed session verification, brute-force lockouts, and immediate logout revocation.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Cross-origin `POST /api/orders` hits `validateSameOriginMutation` (`server.ts:1244`) | Origin host mismatch detected |
| 2 | Returns HTTP `403` before any controller runs; unauthenticated `/api/admin/orders` hits `requireAdminAuth` | Returns HTTP `401` |
| 3 | Legitimate same-origin checkout and authenticated admin calls proceed normally | **Handled Safely (`403` / `401` verified live)** |

#### Conclusion
**Fix Verified** - Cross-origin mutations and unauthenticated admin calls are blocked at the server boundary.
