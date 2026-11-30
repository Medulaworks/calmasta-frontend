# AUTH consumption

## 2026-11-28 — account profile failure diagnostics

- **What was done (files + behavior):** `src/server/auth/service.ts` now distinguishes successful credential authentication followed by failed `/account/me` profile loading. It returns HTTP 502 with a safe diagnostic code, upstream status, allowlisted backend code, and correlation reference; raw upstream messages and bodies are not exposed. Structured server logs record the same safe diagnostic fields.
- **Proof (command + result + revision):** Focused `src/server/auth/service.test.ts` diagnostics passed 2/2; `pnpm run typecheck` and `git diff --check` passed. Staging API `/health` and `/ready` each returned HTTP 200. No staging signup/login request was sent.
- **What is NOT done:** The original staging failure’s exact upstream response cannot be recovered because the old BFF response omitted it; backend root cause and deployed behavior remain unverified. Change is local only; no commit, push, or deployment.
- **Next action (task ID + files):** FE-A04 — after this diagnostic change is deployed, retry staging login/signup and use its correlation reference to inspect the corresponding backend failure.

## 2026-11-09 — hosted rollout and verification

- **What was done (files + behavior):** Pulled and deployed latest fixes for both repositories. Deployed staging backend (7b8b046), production backend (7b8b046), and production frontend (fdcb2b1). Verified playback auth/error handling with support references, fail-closed telemetry (503), and process health.
- **Proof (command + result + revision):** Backend PG16 isolated suite: 288/288 passed, 122 OpenAPI paths. Frontend suite: 358/358 passed; tsc --noEmit and next build passed. Live checks: /auth/login returns 200, unauthenticated playback returns 401 with correlationId, telemetry returns 503.
- **What is NOT done:** Automated probe execution & alert delivery remain blocked awaiting operator provisioning of dedicated fixture credentials/capture ID and authorized on-call notification destination.
- **Next action (task ID + files):** OTEL-09/OPERATIONS — operator provisions operator-owned fixture capture ID and session cookie in protected env for scripts/check-playback.cjs, and designates alert destination.

## 2026-11-09 — runtime source published on main and staging

- **What was done (files + behavior):** Published frontend runtime commit20bc27c and backend7b8b046 to main/staging in the Medulaworks repositories. Both source trees contain the tested auth/playback and active-meeting safeguards. Server handoff now directs pull/deploy of committed source; patch artifacts are historical references.
- **Proof (command + result + revision):** Atomic non-force pushes succeeded; remote ls-remote confirmed both branches equal20bc27cfrontend/7b8b046backend before this documentation-only checkpoint. Source proof remains358/358frontend,typecheck/build and288/288backend,122OpenAPIpaths; no source changes since checks. Tracking refs refreshed and worktrees clean before this checkpoint.
- **What is NOT done:** Hosted deployment/incident cause, playback fixture monitoring/collector receipt/alert delivery and unrelated mirror updates. No live data or provider mutations; saved earlier transcription stash preserved.
- **Next action (task ID + files):** FE-A04/FE-C02/OTEL-09 — server pulls both repositories and follows backend docs/implementation/HOSTED_AUTH_PLAYBACK_DUPLICATE_FIX_PROMPT.md; deploy source without reapplying patches. WORK_PLAN.md criteria and hosted acceptance remain separate.


## 2026-11-09 — playback diagnostics and duplicate submission safeguards

- **What was done (files + behavior):** On frontend2983a09, server/auth diagnostics.ts/service.ts/store.ts now emit safe per-request BFF failure stages, frontend/upstream references and trace context without private payloads. upload-client adds support references and reads duplicate responses; capture-form/capture-menu guard in-flight submits and explain existing captures. Browser telemetry ingress fails closed to prevent arbitrary private-message forwarding; stale admin stub test updated to real denial propagation. Backend93ae1e3 local follow-up adds atomic active-meeting guard and read-only probe. Existing empty-speech UI retained.
- **Proof (command + result + revision):**2983a09 plus local diff; full Vitest358/358 across50files, tsc --noEmit and next build passed. New auth/capture regressions observed red before fixes; review findings corrected/rechecked. Backend disposable-PG18 full288/288 and122-path OpenAPI valid. Source/fixture checks only; no browser/live provider runs. git diff --check clean.
- **What is NOT done:** No commit/push/deploy, production auth root-cause proof, live session/media changes, notification sends, collector receipt or scheduled probe. Browser arbitrary-message collection intentionally unavailable; server logs must be collected separately. Older local backend transcription edits preserved in named stash and temporary patch before sync; deployed equivalent retained.
- **Next action (task ID + files):** FE-A04/FE-C02/OTEL-09/B01/B03 — operator uses sibling calmasta-api/docs/implementation/HOSTED_AUTH_PLAYBACK_DUPLICATE_FIX_PROMPT.md and both release patches to deploy, trace original failure and prove scheduled fixture detection plus authorized alert delivery. WORK_PLAN.md criteria; local verification does not close hosted acceptance.


Tasks: FE-A01/FE-A02/FE-A03/FE-A04/FE-A05/FE-R01/FE-R02. [Acceptance and authoritative statuses](../WORK_PLAN.md) · [API readiness](../API_READINESS.md) · [Backend references](../BACKEND_REFERENCE.md).

Target files: src/components/login.tsx, onboarding.tsx, profile/profile-view.tsx, src/lib/profile-client.ts, src/server/auth/

Core auth/profile/onboarding APIs exist; next work is frontend bootstrap/contract hardening. Avatar APIs and guaranteed avatar/password metadata remain pending; real auth proof is gated.

## Current checkpoint

- **What was done (files + behavior):** Replaced direct frontend PostgreSQL connection with `ApiAuthStore` calling `/internal/auth/*` on `calmasta-api` (`BffSessionController`), removed all `DATABASE_URL` references from frontend, and wired avatar upload/complete/delete (`FE-X02` / `B-AUTH-02`) and `passwordUrl` in `profile-client.ts`, `avatar-client.ts`, and `profile-view.tsx`.
- **Proof (command + result + revision):** `pnpm typecheck && pnpm test && pnpm lint` and `git grep -i "database_url\|databaseurl"` (0 matches) verified on revision e9ad534; live retired identity provider login/callback verified creating user and session in PostgreSQL.
- **What is NOT done:** Live R2 avatar/audio upload and playback verification (`FE-C03`) pending R2 bucket credentials and CORS setup.
- **Next action (task ID + files):** FE-C03 — configure R2 credentials/CORS in `calmasta-api` and verify live avatar and audio upload/playback.

## 2026-10-28 — internal auth corrective checkpoint

- **What was done (files + behavior):** Corrected internal authentication on feature/internal-authentication: POST login/register, explicit anonymous verification/recovery handlers and pages, password change/profile controls, backend-owned Google callback issuing internal sessions, opaque cookies, backend-authoritative profile and user UUID, cross-instance refresh leases, same-origin input bounds and verified BFF client-IP rate identity. Removed unused frontend openid-client/jose and all frontend Google credentials. Active README/env updated; unrelated consumers preserved.
- **Proof (command + result + revision):** Frontend base0086291 plus feature worktree; pnpm typecheck and pnpm test passed172/172 across22 files; pnpm build compiled46 pages/routes; focused authentication eslint --max-warnings=0 passed after unused-icon cleanup; git diff --check passed. Backend base914c43b fixture suite passed116/116 and37-path OpenAPI, including local signed Google wire validation and migration/UUID preservation. Fixture proof only, no browser or real provider acceptance.
- **What is NOT done:** Deployed proxy/header contract, SMTP delivery, Google credentials/consent acceptance, production migrations009/010/grants/backups and end-to-end deployed browser checks. Private .env was not edited; old keys may remain unused until operator cleanup. No commits/push/merge/deploy, production DB mutation, live allowance/rate changes, paid calls or browser automation. Earlier hosted-provider setup instructions in historical tracker entries are superseded.
- **Next action (task ID + files):** FE-A04/AUTH-LIVE — follow ../calmasta-api/docs/implementation/HANDOFF.md and migration plan. Match frontend/backend SESSION_SECRET; configure APP_URL/CALMASTA_API_URL and verified trusted ingress before AUTH_TRUST_PROXY=true. Google credentials and SMTP belong only on backend. Apply reviewed migration009/010 via operator, deploy both feature versions, then manually test signup/email verification/password login/Google/recovery/change/current-all logout and record sanitized evidence.

## 2026-10-28 — retired-provider cleanup

- **What was done (files + behavior):** Removed retired-provider variables/references from frontend local/staging/production env files and historical docs. Internal auth configuration and unrelated credentials preserved.
- **Proof (command + result + revision):** feature/internal-authentication working tree; case-insensitive scan including ignored env/docs reports zero remaining references; git diff --check passed. Secret values never printed. Runtime unchanged; no application tests rerun for this cleanup.
- **What is NOT done:** Deployed environment/dashboard changes, history rewriting, migration/provider verification, commits/push/merge/deploy. Production internal-auth setup remains pending as recorded in the backend progress document.
- **Next action (task ID + files):** FE-A04/AUTH-DEPLOY — follow ../calmasta-api/docs/implementation/HANDOFF.md for matching secrets, SMTP/Google and verified trusted-proxy setup.

## 2026-10-28 — registration diagnostic support

- **What was done (files + behavior):** FE-A04 remains IN_PROGRESS/PARTIALLY_TESTED. Authorized backend src/common/errors.ts now logs sanitized server failures; backend test/errors.test.cjs verifies redaction/correlation. Frontend runtime preserved.
- **Proof (command + result + revision):** Backend feature worktree: pnpm run build && node --test test/errors.test.cjs && git diff --check passed (3/3). Synthetic exception checks only; no real registration/provider/database verification.
- **What is NOT done:** Registration 500 root cause remains unverified pending a retried request and sanitized backend diagnostic; no migrations or browser automation.
- **Next action (task ID + files):** FE-A04/A03 — inspect api_request_failed from ../calmasta-api/src/common/errors.ts and repair only the evidenced failure.

## 2026-10-28 — endpoint context in server error logs
- **What was done (files + behavior):** FE-A04 diagnostic support IMPLEMENTED in src/server/auth/runtime.ts + runtime.test.ts: server-failure logs include HTTP method and endpoint template; query strings, parameter values, request bodies and raw exceptions excluded. Frontend awaits handler responses to log upstream 5xx and catch rejected handlers.
- **Proof (command + result + revision):** Base 0086291 plus existing working changes; pnpm exec vitest run src/server/auth/runtime.test.ts passed (4/4); pnpm typecheck, targeted eslint and git diff --check passed. Regression failures observed before fixes; synthetic diagnostic checks PASSED.
- **What is NOT done:** Live registration root cause/acceptance remains unverified; broader auth status stays partially tested. No database/provider calls, migrations, browser automation, commits/push/deploy.
- **Next action (task ID + files):** FE-A04/AUTH-LIVE — inspect the method/endpoint and backend diagnosticCode on the next registration failure, then repair only its evidenced cause.

## 2026-10-28 — internal login navigation
- **What was done (files + behavior):** FE-A02 navigation refinement IMPLEMENTED in src/components/login.tsx: authenticated bootstrap and email/password success use Next router.replace; Google retains the external redirect with connecting feedback, duplicate-click prevention and back-navigation state reset. Sign-in/signup mode switching remains local state.
- **Proof (command + result + revision):** Frontend base0086291 plus existing worktree; pnpm typecheck and targeted eslint passed (zero errors, existing Google img warning); git diff --check passed. Navigation source/type checks only, verification PARTIALLY_TESTED for this refinement.
- **What is NOT done:** Browser/client-transition and real Google acceptance unverified; no backend/auth contract changes, live account/provider calls, commits/push/deploy or browser automation.
- **Next action (task ID + files):** FE-A04 — manually verify sign-in/signup navigation and real Google roundtrip after external configuration; registration failure investigation remains open.

## 2026-10-28 — Google connecting spinner
- **What was done (files + behavior):** FE-A02 UI refinement IMPLEMENTED in src/components/login.tsx: Google connecting state uses an aria-hidden animated LoaderCircle with connecting text and no ellipsis; existing busy/disabled behavior preserved.
- **Proof (command + result + revision):** Frontend base0086291 plus existing worktree; targeted eslint passed with existing img warning, git diff --check passed. Static verification only.
- **What is NOT done:** Browser/real Google acceptance unverified; no provider calls or auth contract changes.
- **Next action (task ID + files):** FE-A04 — verify configured Google roundtrip manually; registration diagnostics remain available.

## 2026-10-28 — Google icon lint fix
- **What was done (files + behavior):** FE-A02 icon refinement IMPLEMENTED in src/components/login.tsx: replaced Google img with next/image Image at 18×18.
- **Proof (command + result + revision):** Base0086291 plus current worktree; targeted eslint --max-warnings=0, pnpm typecheck and git diff --check passed.
- **What is NOT done:** Browser/real provider checks; broader auth verification unchanged.
- **Next action (task ID + files):** FE-A04 — continue pending registration/provider acceptance.

## 2026-10-28 — authorized application auth migration
- **What was done (files + behavior):** FE-A04: user explicitly authorized applying existing backend migrations009/010 to configured application database. scripts/migrate.ts applied both transactionally; no migration/runtime source changes. Missing authentication schema dependency resolved.
- **Proof (command + result + revision):** Backend base914c43b plus working changes; read-only preflight verified all prior checksums, exactly009/010 pending and zero normalized-email duplicate groups. pnpm run build && pnpm run migrate exited0 (Migrations applied). Read-only postcheck verified both migration records, five auth tables with SELECT/INSERT access, password/lease columns (3), and zero users missing legacy identity mappings.
- **What is NOT done:** Real registration/Google/SMTP/HTTPS/proxy/browser acceptance, independent backup verification and broader deployment validation; broader auth remains IN_PROGRESS/PARTIALLY_TESTED. Separate unknown error not reproduced. No application test accounts, paid jobs, commits/push/deploy or browser automation.
- **Next action (task ID + files):** FE-A04/AUTH-LIVE — retry registration/Google manually and inspect endpoint-tagged diagnostics if any failure remains; no further schema changes needed for009/010.

## 2026-10-28 — Google callback rejection diagnosis and clean error URLs
- **What was done (files + behavior):** FE-A04 diagnostic/error-presentation support IMPLEMENTED: frontend auth/flash.ts + GET /api/auth/error and login.tsx use short-lived HttpOnly error cookie, consume/clear it and redirect failures to clean /login; callback logs safe stage/status/backend code/correlation. Backend auth.service.ts logs allowlisted provider rejection stage/codes without raw errors/claims/tokens.
- **Proof (command + result + revision):** Backend914c43b/frontend0086291 plus existing worktrees; frontend 18/18 targeted auth tests, typecheck and zero-warning focused eslint passed; webpack production build compiled47 routes (Turbopack blocked by internal-port EPERM even after escalation). Backend build and5/5 fixture diagnostic tests passed; both diff checks passed. User retry proves frontend code_exchange reaches backend and receives401 invalid_google_identity, no session established.
- **What is NOT done:** Real Google acceptance/root-cause fix remains unverified pending new backend google_identity_rejected diagnostic. No signature/state/nonce/PKCE checks weakened, no database mutation or live automated provider/account calls, commits/push/deploy/browser automation. Broader auth verification remains PARTIALLY_TESTED.
- **Next action (task ID + files):** FE-A04/AUTH-LIVE — inspect backend auth.service.ts google_identity_rejected on manual retry, fix only its evidenced provider/validation issue, then verify Google session creation.

## 2026-10-28 — Google issuer response preservation
- **What was done (files + behavior):** FE-A04 callback fix IMPLEMENTED: frontend src/server/auth/service.ts preserves single iss parameter through backend exchange and rejects duplicates; backend auth.dto.ts accepts bounded optional iss and auth.service.ts reconstructs the actual issuer response for library validation. OpenAPI regenerated. Existing clean-login error-cookie flow/security checks preserved.
- **Proof (command + result + revision):** Backend914c43b/frontend0086291 plus worktrees; current Google discovery advertises authorization_response_iss_parameter_supported=true. Installed oauth4webapi rejects omitted iss with OAUTH_INVALID_RESPONSE. Frontend regression failed on dropped iss; backend signed local fixture failed before DTO/fix and now rejects absent/wrong issuers and accepts correct issuer. Backend build,6/6 targeted tests and valid37-path OpenAPI passed; frontend19/19 targeted tests, typecheck and zero-warning focused eslint passed; both diff checks passed.
- **What is NOT done:** Fresh real Google roundtrip/session acceptance remains unverified; intermittent GET /auth/google/url unknown diagnostic not reproduced. No real provider tokens/accounts used by automated checks, database changes, commits/push/deploy/browser automation. Broader auth remains PARTIALLY_TESTED.
- **Next action (task ID + files):** FE-A04/AUTH-LIVE — begin a fresh manual Google sign-in and confirm session/profile routing; inspect sanitized callback diagnostics only if it still fails.

## 2026-10-28 — welcome PATCH503 diagnosis
- **What was done (files + behavior):** FE-A04/FE-A02 investigation IN_PROGRESS: confirmed welcome payload role=consultant is valid and mapped to profession. src/server/auth/service.ts now logs safe profile_request_failed stages, transport codes, known lease failures and bounded upstream store status without request content/raw errors; service.test.ts covers redaction/session-stage failure. User reports real Google sign-in now works following issuer fix.
- **Proof (command + result + revision):** Frontend base0086291 plus current worktree; targeted service fixture tests14/14, pnpm typecheck, focused eslint --max-warnings=0 and git diff --check passed. New diagnostic regression failed before implementation. Earlier profile-client4/4 tests passed; source contract supports profession update.
- **What is NOT done:** Welcome PATCH503 root cause/fix and real onboarding completion unverified pending manual retry diagnostic; Google success is user-reported, broader auth remains PARTIALLY_TESTED. No database/provider calls or browser automation by agent.
- **Next action (task ID + files):** FE-A04 — inspect profile_request_failed from src/server/auth/service.ts plus matching backend errors; repair only the evidenced session/transport/profile failure.

## 2026-10-28 — intermittent welcome session-store recovery
- **What was done (files + behavior):** FE-A04 recovery support IMPLEMENTED: backend database/connection-errors.ts classifies fixed driver timeout/connection diagnostics, Database.withConnection retries acquisition once before SQL, BffSessionController sessions/get uses that connection for lease lookup and releases/discards clients correctly; SafeExceptionFilter logs classified safe diagnostics. Frontend profile failure-stage diagnostics preserved.
- **Proof (command + result + revision):** Backend914c43b/frontend0086291 plus worktrees; user reports initial PATCH503 then PATCH200 and backend500 at POST /internal/auth/sessions/get (before profile update). Five-second duration matches configured acquisition timeout; original unknown exception is not proven. Backend recovery/diagnostic regressions failed before fix; build +9/9 targeted checks and PG_BIN=/opt/homebrew/opt/postgresql@18/bin pnpm run test:isolated passed125/125, valid37-path OpenAPI, temporary DB removed. Frontend14/14 service checks/typecheck/focused lint passed; both diff checks passed.
- **What is NOT done:** Actual historic exception classification and live recovery/onboarding completion remain unverified; broader auth stays PARTIALLY_TESTED. No live database changes, SQL retry, lease/identity bypass, real provider/account automation, commits/push/deploy or browser automation.
- **Next action (task ID + files):** FE-A04/AUTH-LIVE — retry welcome save manually; inspect classified backend/session diagnostics on recurrence and finish real onboarding acceptance.

## 2026-10-28 — unavailable commerce/deletion calls and401 diagnosis
- **What was done (files + behavior):** FE-X07 stays BLOCKED: plan-client.ts rejects unsupported plan/deletion operations locally with feature_unavailable, no speculative requests or fake state. settings-data.tsx displays unavailable deletion and no longer treats401 as deletion proof. FE-A04 investigation IN_PROGRESS: auth/service.ts logs safe missing-cookie/unavailable-session/access-token/refresh rejection reasons; plan-client.test.ts and service.test.ts cover no-request guards and diagnostic redaction.
- **Proof (command + result + revision):** Frontend base0086291/backend914c43b plus current worktrees; backend source/current37-path OpenAPI contains no plan/account-deletion contracts, matching existing backend gap rows M2 E01–E07/M9 S02. Focused frontend tests20/20, pnpm typecheck, zero-warning focused eslint and git diff --check passed; new no-request/401 diagnostic tests failed before fixes.
- **What is NOT done:** Intermittent authenticated GET /api/me401 root cause/fix remains unverified pending new reason log; plan/deletion backend scope remains unavailable and is not implemented. No auth bypass, invented deletion/sale, browser automation or live database mutation.
- **Next action (task ID + files):** FE-A04 — inspect profile_session_rejected/auth_session_rejected from auth/service.ts after manual sign-in; FE-X07 waits for canonical M2/M9 contracts.

## 2026-10-28 — disable all-device sign-out controls
- **What was done (files + behavior):** FE-A04 requested UI restriction IMPLEMENTED in profile/profile-view.tsx and shell/top-bar.tsx: all-device sign-out buttons are natively disabled with unavailable tooltip; profile confirmation trigger removed and copy updated. Current-device sign-out preserved; backend logout contract unchanged.
- **Proof (command + result + revision):** Frontend base0086291 plus current worktree; focused eslint --max-warnings=0, pnpm typecheck and git diff --check passed. Static UI checks only.
- **What is NOT done:** Browser verification; intermittent authenticated401 investigation remains unresolved.
- **Next action (task ID + files):** FE-A04 — inspect safe session rejection diagnostics on recurrence; re-enable all-device controls only when requested.

## 2026-10-28 — account-backed mode and theme preferences
- **What was done (files + behavior):** FE-A05 appearance persistence IMPLEMENTED: backend migration011 adds constrained user_profiles theme/mode; profile DTO/service/OpenAPI and frontend profile BFF/client accept independent fields. theme/appearance-provider.tsx + theme-picker.tsx hydrate server preferences, preview immediately, serialize saves and restore prior choice/show errors on failure; AppShell/welcome integrate hydration and settings copy reflects account storage. Browser storage remains first-paint cache.
- **Proof (command + result + revision):** Backend914c43b/frontend0086291 plus existing worktrees; initial regressions failed, then35 frontend tests/typecheck/zero-warning focused lint/webpack build passed. Focused disposable backend auth tests22/22 and valid41-path OpenAPI passed, including per-user persistence, defaults, invalid/null rejection, auth and independent-field updates. Full suite131/132: unrelated concurrent route-list test OpenAPI groups implemented operations by module/audience and retains business routes failed due added plan/calendar/deletion routes. Explicit user DB persistence authorization: prior migration checksums matched, only011 pending; migrator applied011 and read-only catalog check verified both non-null columns/defaults.
- **What is NOT done:** Manual browser/cross-device/failed-save interaction acceptance and unrelated OpenAPI expected-route repair; broader auth stays partially tested. No other migrations, production test-account writes, paid processing, provider calls, commits/push/deploy or browser automation.
- **Next action (task ID + files):** FE-A05/AUTH-LIVE — manually change mode/theme in menu/settings, reload/sign in on another device, verify saved choice and error rollback; coordinate unrelated route-list test with active backend endpoint work.

## 2026-10-28 — authenticated dashboard URL namespace
- **What was done (files + behavior):** FE-R01 IMPLEMENTED: authenticated page files moved to src/app/dashboard/, workspace shell retained in dashboard/(app), admin/welcome/change-password keep separate layouts. Updated navigation, search/capture/library/profile/plan links and auth destinations; app-routes.ts canonicalizes legacy backend links/returnTo and next.config.ts redirects12 legacy page families. Home nav uses exact matching. Public login/recovery/verification/booking and API paths preserved.
- **Proof (command + result + revision):** Frontend base0086291 plus existing worktree; initial route/returnTo regressions failed, then pnpm test passed189/189 across26 files, webpack production build passed47 routes showing authenticated /dashboard paths, pnpm typecheck and focused zero-warning eslint passed. Build routes-manifest verifies12 legacy families with307 redirects; git diff --check passed. Stale generated route types were refreshed by build.
- **What is NOT done:** Browser navigation/authentication roundtrip verification; broader live auth checks remain partial. No backend runtime/schema changes, provider calls, commits/push/deploy or browser automation.
- **Next action (task ID + files):** FE-R01/FE-A04 — manually navigate /dashboard/voice, library detail/admin/welcome and a legacy deep link; verify sign-in returnTo routing if desired.

## 2026-10-28 — authentication page URL namespace
- **What was done (files + behavior):** FE-R02 auth namespace IMPLEMENTED: frontend auth/login, auth/reset-password, auth/verify-email and auth/change-password replace old page locations. next.config.ts redirects old root auth pages and prior dashboard/change-password directly; links, login/logout/session-error destinations, flash cookie redirect and safe returnTo updated. Backend email.service.ts generates canonical /auth verification/recovery links. Google callback/API paths unchanged; welcome remains /dashboard/welcome. Active frontend README/architecture refreshed.
- **Proof (command + result + revision):** Backend914c43b/frontend0086291 plus worktrees; initial page/redirect/email regressions failed. Frontend pnpm test191/191 across27 files, production webpack build47 routes, pnpm typecheck and zero-warning focused lint passed; build manifest verifies four legacy auth redirects plus prior dashboard password-change path. Backend build and8/8 fixture tests passed, including canonical email links with preserved synthetic tokens; both diff checks passed.
- **What is NOT done:** Real browser/signup/Google/email click-through acceptance, no real mail/provider/account/database calls. Broad auth acceptance remains partial; no commits/push/deploy/browser automation.
- **Next action (task ID + files):** FE-R02/AUTH-LIVE — manually verify /auth/login, signup/recovery modes and old verification/recovery links; all provider callback settings continue using /api/auth/callback.

## 2026-10-28 — forgot-password SMTP TLS correction
- **What was done (files + behavior):** FE-A04 SMTP configuration correction IMPLEMENTED: backend ignored .env SMTP_SECURE changed false→true for existing port465; .env.example explains465 implicit TLS versus587 STARTTLS. Frontend login.tsx distinguishes temporary503 delivery failure and429 throttling from invalid requests. No credentials or SMTP host/recipient/token values printed.
- **Proof (command + result + revision):** Backend914c43b/frontend0086291 plus worktrees; user backend log confirms email_unavailable at POST /auth/forgot-password. No-mail SMTP verification: prior secure=false timed out, secure=true authenticated successfully; after env edit configured transport verified with normal10s/10s/15s timeouts (a shorter5s probe failed). Frontend focused eslint --max-warnings=0/typecheck and both diff checks passed.
- **What is NOT done:** Real recovery-email delivery/reset click-through acceptance; verification sent no mail and performed no database/account mutations. No commits/push/deploy/browser automation; broad auth verification remains partial.
- **Next action (task ID + files):** FE-A04/AUTH-LIVE — retry forgot-password manually after dev watcher reload; verify delivery and /auth/reset-password single-use flow.

## 2026-10-28 — recovery form success and back navigation
- **What was done (files + behavior):** FE-A02 recovery UI refinement IMPLEMENTED in src/components/login.tsx: reset-password mode hides Google/account-switch sections, adds labeled back arrow returning to prior sign-in view, disables email during request/after success and changes successful submit action to Return. Returning clears success/error/password state; successful form cannot resubmit recovery mail.
- **Proof (command + result + revision):** Frontend base0086291 plus existing worktree; pnpm exec eslint src/components/login.tsx --max-warnings=0, pnpm typecheck and git diff --check passed. Static UI/state checks only.
- **What is NOT done:** Browser/recovery-email delivery acceptance; no API/backend/database changes, live emails, commits/push/deploy or browser automation.
- **Next action (task ID + files):** FE-A02/FE-A04 — manually confirm forgot-password view, successful disabled email + Return action and back-arrow navigation when testing recovery delivery.

## 2026-10-29 — password visibility toggle
- **What was done (files + behavior):** FE-A02 UI refinement IMPLEMENTED in src/components/login.tsx: password eye/eye-off button toggles masking in sign-in/signup, uses accessible labels/pressed state and resets masking on mode changes; button never submits form.
- **Proof (command + result + revision):** Frontend base0086291 plus current worktree; focused eslint --max-warnings=0, pnpm typecheck and git diff --check passed.
- **What is NOT done:** Browser verification; no authentication/API/backend changes or live provider calls.
- **Next action (task ID + files):** FE-A02 — manually check password toggle when testing sign-in/signup.

## 2026-10-29 — recovery success hides email field
- **What was done (files + behavior):** FE-A02 UI refinement IMPLEMENTED in src/components/login.tsx: successful forgot-password view hides email label/input while retaining success message and Return action.
- **Proof (command + result + revision):** Frontend base0086291 plus current worktree; focused eslint --max-warnings=0 and git diff --check passed.
- **What is NOT done:** Browser verification; no backend/API changes.
- **Next action (task ID + files):** FE-A02 — manually confirm recovery success view during acceptance.

## 2026-10-29 — shared login and verification layout
- **What was done (files + behavior):** FE-A02 UI refinement IMPLEMENTED: extracted existing split-screen branding/content panel into src/components/auth-layout.tsx, reused by login.tsx and auth-account-action.tsx verification mode. Verification heading/messages/buttons/navigation use login visual conventions; reset/change-password presentation and verification API/token behavior preserved.
- **Proof (command + result + revision):** Frontend base0086291 plus current worktree; focused eslint --max-warnings=0, pnpm typecheck and git diff --check passed. Static UI/component verification only.
- **What is NOT done:** Browser/real email verification acceptance; no API/backend changes, provider calls, commits/push/deploy or browser automation.
- **Next action (task ID + files):** FE-A02/FE-A04 — manually verify /auth/verify-email responsive layout and email action flow during acceptance.

## 2026-10-29 — automatic email verification
- **What was done (files + behavior):** FE-A02 automatic verification IMPLEMENTED in auth-account-action.tsx + lib/email-verification.ts: valid email-link token submits to existing POST /api/auth/verify-email on mount, loading spinner/success/error feedback shown, manual Verify button removed. Missing/expired links retain resend option. Component-scoped request sharing prevents duplicate single-use token submissions during Strict Mode; existing URL token removal preserved. Password forms remain manual.
- **Proof (command + result + revision):** Frontend base0086291 plus current worktree; new verifier tests3/3 passed (request sharing, missing/new tokens, expiry/network redaction), focused eslint --max-warnings=0, pnpm typecheck and git diff --check passed. No real token/provider/mail calls.
- **What is NOT done:** Browser/real email-link acceptance; no backend/API contract changes, database mutation, commits/push/deploy or browser automation.
- **Next action (task ID + files):** FE-A02/FE-A04 — manually open a verification email and confirm automatic success + Continue; check missing/expired-link resend state.

## 2026-10-29 — verification resend countdown
- **What was done (files + behavior):** FE-A02 UI refinement IMPLEMENTED in auth-account-action.tsx: successful verification-email resend hides its button and shows a60-second countdown; button returns at zero. Deadline-based timer handles delayed/background ticks, guards early resends and cleans up on unmount; failed requests do not start cooldown.
- **Proof (command + result + revision):** Frontend base0086291 plus current worktree; focused eslint --max-warnings=0, pnpm typecheck and git diff --check passed. Static UI/timer checks only.
- **What is NOT done:** Browser timer/real email delivery acceptance; cooldown is frontend UX, existing backend rate limits preserved. No API/backend changes or live requests.
- **Next action (task ID + files):** FE-A02/FE-A04 — manually request verification email and confirm1:00 countdown then resend button return.

## 2026-10-29 — top menu sign-out loading feedback
- **What was done (files + behavior):** FE-A04 UI refinement IMPLEMENTED in `src/components/shell/top-bar.tsx`: the account-menu sign-out button disables during logout, shows a spinner and “Signing out…”, and displays a safe retry message if logout fails.
- **Proof (command + result + revision):** `pnpm exec eslint src/components/shell/top-bar.tsx --max-warnings=0 && pnpm typecheck && git diff --check` passed; no live logout request.
- **What is NOT done:** Browser interaction check; logout API/provider behavior unchanged.
- **Next action (task ID + files):** FE-A04 — manually confirm loading state and failed-request retry in `src/components/shell/top-bar.tsx`.

## 2026-10-29 — disabled Microsoft sign-in option

- **What was done (files + behavior):** FE-A02 UI refinement IMPLEMENTED in src/components/login.tsx: added Continue with Microsoft below Google on sign-in/signup, using existing secondary button styling and a Microsoft mark; native disabled button has no handler or provider route.
- **Proof (command + result + revision):** dded46a working tree: pnpm exec eslint src/components/login.tsx, pnpm typecheck and git diff --check passed. Verification PARTIALLY_TESTED for this UI refinement (static checks).
- **What is NOT done:** Microsoft authentication integration and browser/visual verification; no provider calls, deployment or browser automation.
- **Next action (task ID + files):** FE-A02 — manually inspect src/components/login.tsx on /auth/login when browser verification is authorized; Microsoft remains disabled.

## 2026-10-30 — proposed backend auth-code handoff

- **What was done (files + behavior):** Added docs/backend-auth-code-flows-handoff.md for FE-A02/FE-A04: proposed additive code delivery, legacy-link compatibility, conditional backend authentication, security requirements, implementation order and acceptance checklist. Runtime and existing task statuses unchanged.
- **Proof (command + result + revision):** Source/contract inspection at frontend 200c70e, feature 3f57939 and backend e88588d; git diff --check and handoff structure checks passed. Documentation checks only; no runtime evidence or endpoint implementation claimed.
- **What is NOT done:** Backend contracts/migrations, frontend integration, live mail/provider checks, rebrand/redesign, commits/push/deploy. Canonical backend M1/gap tracker registration remains backend implementer work.
- **Next action (task ID + files):** Backend M1 owner registers proposal in ../calmasta-api/docs/implementation/FRONTEND_CONTRACT_GAPS.md and WORK_PLAN.md, then implements/tests compatibility before FE-A02 consumers change.

## 2026-10-30 — verification and recovery code consumption

- **What was done (files + behavior):** FE-A02 code flows IMPLEMENTED: src/lib/auth-code-flow.ts + tests own pending/cooldown/errors and ephemeral reset grant; src/components/auth-code-form.tsx + email-code-verification.tsx add current-style code forms while preserving AuthAccountAction token pages. login.tsx explicitly requests code delivery for signup; new /api/auth/verify-reset-code route and server/auth service/runtime forward bounded actions, delivery and authenticated unverified sessions for code verification; ambiguous credentials rejected. Microsoft/Google, query/capture controls and branding preserved. Earlier handoff proposal is superseded by backend docs/runbooks/auth-code-flows.md for exact contracts.
- **Proof (command + result + revision):** Frontend200c70e + working changes; backend e88588d + local implementation per runbook/OpenAPI. New BFF tests reproduced 3 expected failures before implementation; final node_modules/.bin/vitest run src/lib/auth-code-flow.test.ts src/lib/email-verification.test.ts src/lib/auth-routes.test.ts src/server/auth/service.test.ts src/server/auth/service.public.test.ts src/server/auth/runtime.test.ts src/server/auth/security.test.ts src/server/auth/store.test.ts src/server/auth/flash.test.ts passed71/71 across9files. node_modules/.bin/tsc --noEmit, targeted eslint --max-warnings=0 and git diff --check passed; pnpm build passed51pages/routes. Read-only configured remote /openapi.json was reachable but did not advertise /auth/verify-reset-code. Fixture verification PASSED; hosted acceptance pending. pnpm build auto-synchronized the pre-existing dependency tree; only its unrelated lockfile edit was restored, no dependencies added.
- **What is NOT done:** Hosted code endpoint deployment/migration/grants, real mail/HTTPS/OAuth acceptance, browser checks; no backend edits, live email, migration, commit/push/deploy. No silent fallback to links. FE-A04 remains IN_PROGRESS/PARTIALLY_TESTED; local tests do not establish hosted readiness.
- **Next action (task ID + files):** FE-A04 / backend B-AUTH-03 deployment owner confirms deployed migration021/API contract and intended environment; then authorize synthetic end-to-end code/link acceptance. FE-A02 files above await that integration proof; backend runbook remains canonical.

## 2026-10-31 — recovery success return navigation

- **What was done (files + behavior):** FE-A02: src/components/auth-code-form.tsx recovery success/sign-in link invokes existing parent onBack handler instead of navigating to the already-active /auth/login URL; parent restores signin mode and clears password/error state. Verification navigation retains its existing destination.
- **Proof (command + result + revision):** Frontend200c70e plus preserved working changes; node_modules/.bin/eslint src/components/auth-code-form.tsx --max-warnings=0, node_modules/.bin/tsc --noEmit and git diff --check passed. Source/state-path inspection only; no browser verification claimed.
- **What is NOT done:** Manual browser confirmation and hosted acceptance; no backend changes, commit/push/deploy.
- **Next action (task ID + files):** FE-A02 — manually select Back to sign in after recovery success at /auth/login and confirm sign-in form appears; FE-A04 hosted acceptance remains pending.

## 2026-10-31 — remaining return-to-sign-in actions

- **What was done (files + behavior):** FE-A02: audited recovery, token reset/change-password, verification and account-deleted return actions. Added verification-sign-in-link.tsx using existing auth-client signOut to clear the current session before returning; code and link verification now avoid the login→verification redirect loop, show pending/error states and preserve sessions on failed logout. Recovery retains parent-mode reset; other page links retain distinct destinations. Added focused signOut navigation/failure tests. User reports local signup/code/setup, recovery/new-password/login, resend/incorrect/legacy links and Google/Microsoft flows all work.
- **Proof (command + result + revision):** Frontend200c70e + preserved worktree; node_modules/.bin/vitest run src/lib/auth-client.test.ts src/lib/auth-code-flow.test.ts src/lib/email-verification.test.ts src/lib/auth-routes.test.ts passed22/22 across4files; targeted eslint, TypeScript and diff check passed. User report is manual local acceptance, not agent browser proof; new verification return action still awaits manual confirmation.
- **What is NOT done:** Hosted readiness/HTTPS/provider acceptance, browser automation or new live auth requests; no backend changes, commit/push/deploy. FE-A04 remains partial.
- **Next action (task ID + files):** FE-A02 — manually select Back to sign in from code and link verification to confirm signout/signin without a redirect loop; FE-A04 hosted acceptance remains pending.

## 2026-10-31 — Microsoft sign-in request origin correction

- **What was done (files + behavior):** FE-A02: Microsoft URL request in login.tsx now uses POST and src/app/api/auth/microsoft/url/route.ts exports POST, retaining service origin checks. Browser same-origin GET lacked required Origin and was mislabeled as configuration failure. server/auth/service.ts now preserves origin-error status and upstream machine errors; transport failures use generic temporary-unavailability copy. Fixture tests cover rejected origins and same-origin POST transaction creation. User confirms local code/link/Google flows work, explicitly excluding Microsoft; that supersedes earlier blanket acceptance report.
- **Proof (command + result + revision):** Frontend200c70e dirty; regression first failed503-vs403, then focused9file auth/session run passed73/73; targeted eslint, TypeScript and git diff --check passed. next build failed due Turbopack CSS worker port-binding EPERM, including escalated retry; no successful new production-build claim. Backend env presence inspection found calendar Microsoft credential fallback present; no values printed and no live provider transaction initiated.
- **What is NOT done:** Real Microsoft login/provider callback acceptance; credential validity/redirect registration and hosted acceptance unverified. Build blocked by local worker permission. No backend/env changes, live email, browser automation, commit/push/deploy.
- **Next action (task ID + files):** FE-A04 — retry Microsoft button manually and inspect exact surfaced error if any; backend Microsoft configuration is owned by backend M1. Repeat production build when Turbopack worker binding is available.

## 2026-10-31 — authorized auth checkpoint

- **What was done (files + behavior):** FE-A02 selective auth-code implementation reviewed for local commit; user confirms all local flows including Microsoft now work. Existing handoff and prior working changes included intentionally. Rebrand/showcase excluded.
- **Proof (command + result + revision):** Frontend200c70e dirty; focused10file auth/session75tests passed, TypeScript/targeted lint/diff checks passed. Local manual acceptance user-reported; no new hosted/provider proof. Prior Turbopack build remains blocked by worker port permission.
- **What is NOT done:** Hosted deployment/acceptance and remote push; FE-A04 remains partial. User authorized local commits and selective presentation imports, not original PR merge or deployment.
- **Next action (task ID + files):** FE-C02/FE-L02 — port skeleton/status/meeting notifications from feature3f57939 onto current staging consumers in separate commits, retaining query/capture controls; keep rebrand/auth redesign separate.

## 2026-10-31 — separately approved auth design and Jooba rebrand

- **What was done (files + behavior):** FE-A02 presentation IMPLEMENTED: imported auth-layout/showcase/stage from feature3f57939, showcase CSS and shared auth-styles; applied styling to current login/code/legacy-link forms and visible Jooba copy/metadata across app/components. Kept visible native code input/manual submit, reduced-motion particle hiding and generic/policy-derived operational assistant names. Storage/event/API/session identifiers and existing leaf asset paths preserved; PR_SELECTIVE_IMPORT.md supersedes prior design deferral.
- **Proof (command + result + revision):**7c87052 + uncommitted design patch; exact commands in evidence/2026-10-31-auth-design-import.md:141focused tests, TypeScript, targeted design lint/diff and51-route next build passed. AST comparison: auth function/callback bodies unchanged excluding JSX; protected server/auth-controller/query/mutation/storage modules unchanged. Read-only review found no logic blocker; minor visual/editing/reduced-motion findings addressed.
- **What is NOT done:** Manual visual/responsive/focus/reduced-motion and hosted acceptance; no browser automation, backend/env edits, live email/provider calls, commit/push/deploy or original PR merge. Design verification remains PARTIALLY_TESTED.
- **Next action (task ID + files):** FE-A02 — manually review /auth/login (signin/signup/recovery), /auth/verify-email and existing reset links at mobile/desktop sizes; confirm forms/focus and branding before a separate design checkpoint. FE-A04 hosted acceptance remains pending.

## 2026-10-31 — public privacy policy placeholder

- **What was done (files + behavior):** FE-A02 supporting public UI: added src/app/privacy-policy/page.tsx at /privacy-policy with current Jooba branding, responsive static sections and Back to sign in navigation. Clearly labeled Draft placeholder; no unverified privacy commitments or invented contact details. Existing auth-design changes preserved; user reports the design works locally.
- **Proof (command + result + revision):**7c87052 + existing design/privacy working changes; node_modules/.bin/eslint src/app/privacy-policy/page.tsx --max-warnings=0 and git diff --check passed; node_modules/.bin/next build passed TypeScript and52pages/routes, including static /privacy-policy. No browser check claimed.
- **What is NOT done:** Final privacy policy content, manual new-page review, backend changes, browser automation or commit/push/deploy.
- **Next action (task ID + files):** FE-A02 — review /privacy-policy locally; replace placeholder sections with approved policy content in src/app/privacy-policy/page.tsx when available.

## 2026-10-31 — privacy draft expansion and frozen-lockfile repair

- **What was done (files + behavior):** FE-A02 supporting public UI/release checks: expanded src/app/privacy-policy/page.tsx into a realistic MyJooba draft using user-provided info@myjooba.com, feature-based data/recording/AI/cookie/security/retention/rights sections and contents navigation. Unconfirmed jurisdiction/providers/retention remain explicit. Repaired pnpm-lock.yaml TanStack importer/transitives using existing installed resolution; package.json ranges unchanged. Both runtime changes appeared in shared commit aff752b during checks; this agent did not commit.
- **Proof (command + result + revision):** aff752b; corepack pnpm@10 frozen lockfile-only validation passed; isolated corepack pnpm@10.34.9 install --frozen-lockfile --ignore-scripts completed463packages/exit0. Privacy targeted eslint, TypeScript, diff check and next build52routes passed. Actual commands/results in evidence/2026-10-31-lockfile-privacy.md. No deployed acceptance claimed.
- **What is NOT done:** Final legal approval/business jurisdiction/retention/provider confirmation, manual new-copy review, Vercel redeployment; no backend/auth behavior change, live email, agent commit/push/deploy.
- **Next action (task ID + files):** FE-A02 release owner syncs repaired pnpm-lock.yaml into calmasta-frontend-deploy/main and redeploys; business owner confirms final privacy details in src/app/privacy-policy/page.tsx. FE-A04 hosted acceptance remains pending.

## 2026-11-12 — isolated admin login redirect fix
- **What was done (files + behavior):** FE-ADM01: src/components/admin/admin-shell.tsx now checks /api/admin/me through adminGet instead of the customer /api/me session; 401 redirects, 403 denies access, and service errors remain retryable. Added admin-shell.test.tsx. Implementation IMPLEMENTED; overall verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** 826cdcb + local diff: pnpm exec vitest run src/components/admin/admin-shell.test.tsx (4/4 passed; regression observed failing before fix), scoped ESLint, pnpm typecheck and git diff --check passed. Synthetic session checks only.
- **What is NOT done:** Browser/live login acceptance, commit, push and deployment; backend runtime unchanged.
- **Next action (task ID + files):** FE-ADM01 — retry local /admin/auth/login and confirm admin-shell.tsx retains the dashboard with the isolated admin session; hosted acceptance remains open.

## 2026-11-12 — admin capability bootstrap
- **What was done (files + behavior):** FE-ADM01: admin-shell.tsx loads /api/admin/capabilities before mounting pages and clears permissions on exit/logout/failure; admin-capabilities.ts preserves HTTP status and prevents aborted loads repopulating cache. admins-view.tsx removes the permissive unloaded fallback. admin-shell.test.tsx covers bootstrap/failure/cache cleanup. Implementation IMPLEMENTED; verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** 826cdcb + local diff: pnpm exec vitest run src/components/admin/admin-shell.test.tsx src/lib/capability-guards.test.ts src/lib/admin-import.test.ts passed 16/16 (new bootstrap regressions failed before fix); scoped ESLint, pnpm typecheck and git diff --check passed.
- **What is NOT done:** Browser/hosted acceptance and publication; no processingPaused change or processing resumed. Settings value remains backend-authoritative.
- **Next action (task ID + files):** FE-ADM01 — refresh /admin/settings to load current server permissions; admin-shell.tsx/settings-view.tsx hosted acceptance remains open.

## 2026-11-12 — integration-profile contract correction
- **What was done (files + behavior):** FE-ADM01/CP-03: integrations-view.tsx now consumes replacementEnabled/version/activeVersion/updatedAt from the existing scoped profile API; fixes false missing-key warning, stages with server version, adds explicit activation confirmation and Microsoft OAuth fields, removes nonexistent check route and inaccurate adoption receipts. Added integrations-view.test.tsx. Existing valid ignored backend encryption key preserved; no rotation. Implementation IMPLEMENTED; overall verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** Frontend 826cdcb + local diff: pnpm exec vitest run src/components/admin/integrations-view.test.tsx passed 4/4 after observed red; scoped ESLint, pnpm typecheck and git diff --check passed. Backend node --env-file-if-exists=.env validated secretKey(process.env) returns a key; only boolean printed; git check-ignore .env passed.
- **What is NOT done:** Browser/hosted acceptance, actual credential save/activation/restart, provider calls, DB changes or publication. No key generation needed because local configuration already contains a valid encryption root; existing encrypted profiles remain readable.
- **Next action (task ID + files):** FE-ADM01/CP-03 — refresh /admin/integrations to consume corrected integrations-view.tsx; actual credential replacement and process adoption remain explicit operator actions.

## 2026-11-12 — integration application and change history
- **What was done (files + behavior):** FE-ADM02/CP-03: integrations-view.tsx polls fresh service adoption every5seconds, reports pending/blocked/missing services, and adds paginated change history with administrator, UTC time, action, version, reason and changed field names. ui.tsx supports optional query polling. Confirmation/success copy distinguishes activation from completed application. Implementation IMPLEMENTED; verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** Frontend826cdcb + scoped diff: Vitest integrations-view/admin-shell14/14 passed; scoped ESLint, pnpm typecheck and git diff --check passed. Backend disposable-PG and supervised-process fixtures30/30 plus build/OpenAPI148 passed; independent review findings fixed/rechecked. No browser/provider proof.
- **What is NOT done:** Shared migration052, initial runtime adoption/restart and hosted deployment await operator approval; no paid worker started, credentials changed or processing policy altered.
- **Next action (task ID + files):** FE-ADM02/CP-03 — authorize initial rollout per backend meeting-admin-rollout.md, then verify integrations-view.tsx reports actual API/worker application and scoped history; subsequent activations restart managed running services automatically.

## 2026-11-12 — initial activation rollout authorized
- **What was done (files + behavior):** FE-ADM02/CP-03: user authorized initial shared migration/restart. Backend052 applied; supervised local API restored and selected version applied. History data exists for the page. Prepared scoped source patches and server-agent instructions outside repositories; styling/navigation edits from concurrent work preserved. Implementation IMPLEMENTED; overall verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** Frontend826cdcb/backenda634e0c + tested scoped diffs: migration checksum verified; existing profiles/runtime policy unchanged; local health/ready200; fresh API managed/applied, worker not_running. Two history events carry actor/time. Both release patches reverse-check against current source; previous14frontend/30backend checks unchanged, git diff --check passed.
- **What is NOT done:** No absent worker started, browser/live provider probe, hosted deployment, commit or push. Current environment cannot report both services applied until the worker runs with updated code.
- **Next action (task ID + files):** FE-ADM02/CP-03 — hosted agent uses release archive and SERVER_AGENT_PROMPT.md, deploys source and restarts existing API/worker/frontend through normal release procedure; verify fresh service adoption and history page.

## 2026-11-12 — visible service history expansion
- **What was done (files + behavior):** FE-ADM02: integrations-view.tsx renders history inside the selected service card instead of below all nine services; trigger toggles Change history/Hide history and exposes expanded/control state. Existing actor/time pagination and failure retry preserved. Implementation IMPLEMENTED; overall verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** 826cdcb + scoped local diff: pnpm exec vitest run src/components/admin/integrations-view.test.tsx passed8/8 after new placement/toggle regression failed against prior implementation; scoped ESLint, pnpm typecheck and git diff --check passed.
- **What is NOT done:** Browser verification and hosted deployment; no backend, database, credential or processing changes. Concurrent style/navigation changes preserved.
- **Next action (task ID + files):** FE-ADM02 — refresh /admin/integrations and open history within its service card; hosted agent should use the refreshed scoped release archive for integrations-view.tsx/tests.

## 2026-11-12 — service history table modal
- **What was done (files + behavior):** FE-ADM02: integrations-view.tsx opens shared Dialog with a responsive history table showing time, administrator, action, version, changed fields and reason. Removed inline expansion and duplicate Hide/Close controls; retained shared Escape/backdrop/focus behavior, loading/empty/error/retry and older-page loading. Stable close callback prevents background status polls resetting modal focus. Implementation IMPLEMENTED; overall verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** 826cdcb + scoped diff: integrations-view.test.tsx9/9 passed after modal/table regressions failed against inline implementation; scoped ESLint, pnpm typecheck and git diff --check passed. Existing shared Dialog/DataTable behavior reused.
- **What is NOT done:** Browser visual/keyboard verification or hosted deployment; no backend, DB, credentials or processing changes. Concurrent UI changes preserved.
- **Next action (task ID + files):** FE-ADM02 — refresh /admin/integrations and open Change history modal; hosted agent uses refreshed release archive for integrations-view.tsx/tests.

## 2026-11-12 — subtle history button emphasis
- **What was done (files + behavior):** FE-ADM02: integrations-view.tsx adds a soft accent background/border and stronger hover background to the compact History button, preserving its icon, modal action and concurrent layout edits. Implementation IMPLEMENTED; overall verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** 826cdcb + scoped local class change: pnpm exec eslint src/components/admin/integrations-view.tsx and git diff --check passed. No new test for this styling-only adjustment.
- **What is NOT done:** Browser visual verification or hosted publication; existing release archive is not refreshed by this small style adjustment.
- **Next action (task ID + files):** FE-ADM02 — refresh /admin/integrations to see the tinted History button; include this scoped styling in the next frontend release.

## 2026-11-12 — compact collapsible integration cards
- **What was done (files + behavior):** FE-ADM02: integrations-view.tsx starts each service card collapsed and retains title, smaller tinted History button, last update, status and pending badge in summary. Accessible title/chevron controls independently reveal versions, connectivity, service adoption and mutation controls; History remains a separate modal action. Implementation IMPLEMENTED; overall verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** 826cdcb + scoped local diff: integrations-view.test.tsx11/11 passed after collapse/independence regressions failed before implementation; scoped ESLint, pnpm typecheck and git diff --check passed. Existing modal test adjusted for icon-only leaves and verifies History does not toggle the card.
- **What is NOT done:** Browser visual/keyboard verification and hosted deployment; no backend, database, credential or processing changes. Concurrent styling/navigation edits preserved.
- **Next action (task ID + files):** FE-ADM02 — refresh /admin/integrations for collapsed summaries; hosted agent uses refreshed scoped release archive for integrations-view.tsx/tests.

## 2026-11-12 — applied credential checks on service cards
- **What was done (files + behavior):** FE-ADM02/CP-03: supported Email/OpenRouter/Woo expanded cards now offer Test applied credentials, identify the API-applied version and exclude newer drafts. Added busy/double-click guards, fixed safe outcome messages, stale-result display and test outcomes in modal history. Tests disclose no email delivery, generation or payments and distinguish worker adoption/full workflows. Implementation IMPLEMENTED; overall verification PARTIALLY_TESTED per [criteria](../WORK_PLAN.md).
- **Proof (command + result + revision):** Frontend826cdcb + scoped diff: integrations-view.test.tsx14/14, scoped ESLint, pnpm typecheck and git diff --check passed after new credential-test UI regressions failed before implementation. Backend30/30 disposable PG/local SMTP fixture checks plus build/OpenAPI149 passed; review findings fixed/rechecked.
- **What is NOT done:** No browser or live provider tests, credential change, DB migration or hosted deployment. Current configured credentials are tested only when an authorized admin explicitly clicks the button.
- **Next action (task ID + files):** FE-ADM02/CP-03 — refresh /admin/integrations and expand Email/OpenRouter/Woo; apply/activate first when required. Hosted agent uses refreshed scoped archive for frontend/backend endpoint and metadata changes.

## 2026-11-13 — stopped Node application services
- **What was done (files + behavior):** User requested all running Node services stopped. Sent SIGTERM to six Node application/development processes, including frontend and API watchers; preserved Codex/ChatGPT internal tool processes. No source/configuration/database changes.
- **Proof (command + result + revision):** Process inventory and bounded graceful shutdown: six signalled, zero forced kills, zero remaining Node application processes; lsof shows no listeners on3006/3009. Existing working-tree revisions unchanged.
- **What is NOT done:** No application service restarted, provider call, database mutation, commit or deployment; internal automation tools intentionally remain running.
- **Next action (task ID + files):** F02/FE-ADM02 — start only the desired app with its existing package.json dev script when requested; all application dev servers are currently stopped.

## 2026-11-27 — pending staff invites and resend cooldown
- **What was done (files + behavior):** FE-ADM03: `admins-view.tsx` shows pending invite emails from the authorized invites API, with visible resend controls disabled for 60 seconds after click.
- **Proof (command + result + revision):** Local uncommitted source; frontend typecheck and `git diff --check` passed. No tests or browser automation run.
- **What is NOT done:** Authenticated browser acceptance and release publication.
- **Next action (task ID + files):** FE-ADM03 — verify in `/admin/admins`; `src/components/admin/admins-view.tsx`.

## 2026-11-27 — invite acceptance session routing
- **What was done (files + behavior):** FE-ADM04: BFF invite acceptance now authenticates with the invitee's normal session; clear invalid/stale-link guidance is shown and success routes to admin sign-in.
- **Proof (command + result + revision):** Local uncommitted source; `npm run typecheck` and `git diff --check` passed. Runtime acceptance not performed.
- **What is NOT done:** Authenticated acceptance flow and hosted release verification.
- **Next action (task ID + files):** FE-ADM04 — validate with a fresh invite and its verified recipient; `src/server/auth/service.ts`, `src/app/admin/accept-invite/client.tsx`.

## 2026-11-27 — single-page admin invite onboarding
- **What was done (files + behavior):** FE-ADM04: invitation acceptance now keeps lookup, dynamically selected signup/sign-in, email verification, password recovery, acceptance and admin login on `/admin/accept-invite`; API lookup returns account existence only for the valid invite's bound email.
- **Proof (command + result + revision):** Frontend typecheck/diff check and backend preflight passed. No browser or test run; no invite/account mutation.
- **What is NOT done:** Authenticated end-to-end acceptance and hosted publication.
- **Next action (task ID + files):** FE-ADM04 — verify fresh invite acceptance in browser; frontend `src/app/admin/accept-invite/client.tsx`, BFF `src/server/auth/service.ts`, backend admin invitation controller/service.


## 2026-11-27 — admin permission controls and invite password visibility

- **What was done (files + behavior):** FE-ADM01/FE-ADM04: admin plan, customer, email and integration mutation controls now honor existing capability responses; customer minute/plan actions are unavailable to viewers. Integration permission notices are human-readable. `accept-invite/client.tsx` adds accessible show/hide buttons for the password and confirmation fields.
- **Proof (command + result + revision):** Frontend `npm run typecheck` and `git diff --check` passed. No test/browser acceptance or backend runtime change.
- **What is NOT done:** Manual local role and invite interaction acceptance; no commit/push/deploy.
- **Next action (task ID + files):** FE-ADM01/FE-ADM04 — verify `/admin/plans`, `/admin/customers/[id]`, `/admin/emails`, `/admin/integrations`, and `/admin/accept-invite`.


## 2026-11-27 — admins table sign-in timestamp

- **What was done (files + behavior):** FE-ADM01: `admins-view.tsx` now reads the latest admin session timestamp from the existing customer-detail endpoint instead of forcing `lastSignInAt` to null for the current staff-list response shape. Loading and unavailable states are distinct from “Not yet.”
- **Proof (command + result + revision):** Frontend `npm run typecheck` passed. No test/browser interaction or backend runtime change.
- **What is NOT done:** Live timestamp comparison and hosted publication.
- **Next action (task ID + files):** FE-ADM01 — refresh `/admin/admins` and compare the displayed timestamps with known admin sign-ins.
