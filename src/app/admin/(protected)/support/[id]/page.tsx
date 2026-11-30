import { Suspense } from "react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { SupportThreadView } from "@/components/admin/support-thread-view";
import { SkeletonDetail } from "@/components/ui/skeleton";

async function Detail({ params }: { params: PageProps<"/admin/support/[id]">["params"] }) {
  const { id } = await params;
  return <SupportThreadView id={id} />;
}

export default function TicketPage({ params }: PageProps<"/admin/support/[id]">) {
  return (
    <div className="space-y-5">
      <Breadcrumb items={[{ label: "Support", href: "/admin/support" }, { label: "Ticket details" }]} />
      <Suspense fallback={<SkeletonDetail label="Loading ticket" />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}
