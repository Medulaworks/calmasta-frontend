import { PlansView } from "@/components/admin/plans-view";
import { SettingsPageLayout } from "@/components/admin/section-tabs";

export default function Page() {
  return (
    <SettingsPageLayout title="Plans and pricing" description="Manage the versioned plan catalog and per-store Woo mappings. Customer checkout and existing Pro pricing remain on the current approved configuration.">
      <PlansView />
    </SettingsPageLayout>
  );
}
