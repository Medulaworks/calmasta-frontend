import { BillingPlanForm } from "@/components/admin/billing-plan-form";
import { SettingsPageLayout } from "@/components/admin/section-tabs";

export default function Page() {
  return <SettingsPageLayout title="Create a plan" description="Create a versioned plan catalog entry. It will not be purchasable until a separate checkout integration is approved and deployed."><BillingPlanForm planId={null} /></SettingsPageLayout>;
}
