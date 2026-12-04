# Email deliveries (FE-ADM05)

- **Implementation:** IMPLEMENTED locally; **verification:** PARTIALLY_TESTED.
- **What was done:** Added a Settings → Email deliveries page at `/admin/emails/deliveries`. It consumes `GET /api/admin/emails/deliveries` through the existing same-origin admin client/BFF, filters by period/type/outcome/recipient, shows SMTP result details, paginates, and masks recipient addresses by default. The owner-only `email_delivery_read` capability gates the UI; explicit address reveal is available only when the backend capability permits it. SMTP acceptance is labeled accurately as provider acceptance, not inbox delivery.
- **Proof:** `pnpm exec vitest run src/components/admin/email-deliveries-view.test.tsx` passed 3/3; `pnpm run typecheck`, scoped ESLint, and `git diff --check` passed. Full frontend suite passed 597/597 after updating stale staging-base billing-plan copy assertions. Sibling API preflight and disposable-DB suite passed (716/716), including owner/viewer HTTP coverage. No browser automation or hosted acceptance.
- **What is NOT done:** Full frontend test suite, browser acceptance, paired release, and deployed migration/API adoption.
- **Next action:** FE-ADM05 — finish paired API/frontend review and local verification; then stage publication only with separate authorization.
