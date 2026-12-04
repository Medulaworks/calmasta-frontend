"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function PurchaseSuccessDialog() {
  const router = useRouter();
  const dismiss = () => router.replace("/dashboard/plan");

  return (
    <Dialog title="Payment confirmed" onClose={dismiss} width="max-w-md">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-16 place-items-center rounded-full bg-success/10 text-success ring-1 ring-success/25">
          <Check aria-hidden className="size-8" strokeWidth={2.5} />
        </span>
        <p className="mt-5 text-xl font-semibold">Your purchase is active.</p>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
          Your plan or purchased hours are ready to use. You can review your plan and usage below.
        </p>
        <Button variant="primary" className="mt-6 w-full sm:w-auto" onClick={dismiss}>
          View my plan
        </Button>
      </div>
    </Dialog>
  );
}
