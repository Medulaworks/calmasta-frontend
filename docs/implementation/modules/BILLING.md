# BILLING — FE-PLAN01

- **What was done (files + behavior):** `/admin/plans` lists the versioned backend catalog and keeps separate annual-discount/credit-pack controls. New routes `/admin/plans/new` and `/admin/plans/[id]/edit` cover supported plan terms, versioned edits, risk confirmation, and environment/store scoped Woo product mapping. The legacy fixed plan editor is no longer a competing admin edit surface.
- **Proof (command + result + revision):** Next production build passed; Vitest passed 594/594 across 91 files; typecheck and changed-file ESLint passed.
- **What is NOT done:** No hosted browser acceptance, migration deployment, Woo product verification, WordPress change, or checkout integration. `/dashboard/plan` stays unchanged. `/plan/catalog` already returns versioned rows, but the current frontend does not consume it.
- **Next action (task ID + files):** FE-PLAN01 — review the paired API migration/HTTP test result; staging rollout remains a separate step.
