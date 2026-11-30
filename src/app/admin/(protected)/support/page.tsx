import { AdminHeader } from "@/components/admin/section-tabs";
import { SupportView } from "@/components/admin/support-view";

export default function Page() {
  return (
    <div className="space-y-5">
      <AdminHeader title="Support" description="Support tickets from signed-in users, replies, and the support inbox address." />
      <SupportView />
    </div>
  );
}
