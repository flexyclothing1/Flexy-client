import AdjustmentTable from "@/components/modules/Admin/Inventory/Adjustment/AdjustmentTable";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Stock Adjustments | Admin Dashboard",
  description: "Correct stock quantities in a warehouse",
};

export default async function AdjustmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await searchParams;

  const stringParams: Record<string, string> = {};
  for (const [key, value] of Object.entries(resolvedSearchParams)) {
    if (value) {
      stringParams[key] = Array.isArray(value) ? value[0] : value;
    }
  }

  const initialQueryString = new URLSearchParams(stringParams).toString();

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Stock Adjustments</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Add or remove stock for damage, loss, found items or count corrections. Quantity only, no money.
        </p>
      </div>

      <div className="h-full flex-1 flex-col space-y-8 md:flex bg-card rounded-xl border border-border shadow-sm p-4">
        <Suspense fallback={<div>Loading adjustments...</div>}>
          <AdjustmentTable initialQueryString={initialQueryString} />
        </Suspense>
      </div>
    </div>
  );
}
