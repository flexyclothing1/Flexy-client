import WarehouseTable from "@/components/modules/Admin/Inventory/Warehouse/WarehouseTable";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Warehouses | Admin Dashboard",
  description: "Stock locations and the stock they hold",
};

export default async function WarehousesPage({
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
        <h2 className="text-3xl font-bold tracking-tight">Warehouses</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Where your stock is kept. Online orders and POS sales take stock from the default warehouse first.
        </p>
      </div>

      <div className="h-full flex-1 flex-col space-y-8 md:flex bg-card rounded-xl border border-border shadow-sm p-4">
        <Suspense fallback={<div>Loading warehouses...</div>}>
          <WarehouseTable initialQueryString={initialQueryString} />
        </Suspense>
      </div>
    </div>
  );
}
