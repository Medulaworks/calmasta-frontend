import { AdminHeader } from "@/components/admin/section-tabs";
import { EmailDeliveriesView } from "@/components/admin/email-deliveries-view";

export default function Page() {
  return <div className="space-y-5"><AdminHeader title="Email deliveries" description="Review SMTP acceptance and failures for recent transactional emails. Message content is never stored here." /><EmailDeliveriesView /></div>;
}
