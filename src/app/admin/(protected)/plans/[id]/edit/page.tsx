import { BillingPlanForm } from "@/components/admin/billing-plan-form";
import { SettingsPageLayout } from "@/components/admin/section-tabs";

export default async function Page({ params }: PageProps<"/admin/plans/[id]/edit">) {
  const { id } = await params;
  return <SettingsPageLayout title="Edit plan" description="Save changes as a new plan version. Existing subscription snapshots keep their assigned terms."><BillingPlanForm planId={id} /></SettingsPageLayout>;
}
