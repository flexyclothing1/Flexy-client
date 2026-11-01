import StockCountTable from "@/components/modules/Admin/Inventory/StockCount/StockCountTable";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Stock Count | Admin Dashboard",
  description: "Count the shelves and fix the differences",
};

export default async function StockCountsPage({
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
        <h2 className="text-3xl font-bold tracking-tight">Stock Count</h2>
        <p className="text-muted-foreground text-sm mt-1">
          1. Create a count · 2. Download the sheet and fill in &quot;Counted&quot; · 3. Upload it · 4. Review the
          differences and create the adjustment.
        </p>
      </div>

      <div className="h-full flex-1 flex-col space-y-8 md:flex bg-card rounded-xl border border-border shadow-sm p-4">
        <Suspense fallback={<div>Loading stock counts...</div>}>
          <StockCountTable initialQueryString={initialQueryString} />
        </Suspense>
      </div>
    </div>
  );
}
