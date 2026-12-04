# BILLING — FE-PLAN01

- **What was done (files + behavior):** `/admin/plans` lists the versioned catalog and keeps separate annual-discount/credit-pack controls. Dedicated create/edit pages support versioned terms and scoped Woo product mappings. `/dashboard/plan` reads configured feature bullets from `GET /plan`, with existing copy as fallback, and shows payment success in an accessible dialog. Plan saves and mapping saves/removals use the shared sound-enabled toast.
- **Proof (command + result + revision):** Earlier feature build/tests passed before this follow-up; current changes pass `pnpm run typecheck` and `git diff --check`. No browser acceptance.
- **What is NOT done:** This follow-up is local and not pushed or deployed. No Woo mapping is wired into checkout; checkout actions are unchanged. Hosted behavior is not verified.
- **Next action (task ID + files):** FE-PLAN01 — authorize publication of the plan admin, customer plan and success dialog changes; verify them in staging.
