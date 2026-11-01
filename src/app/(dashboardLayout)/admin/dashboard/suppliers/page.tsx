import SupplierTable from "@/components/modules/Admin/Supplier/SupplierTable";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Suppliers | Admin Dashboard",
  description: "Manage the suppliers you buy stock from",
};

export default async function SuppliersPage({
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
        <h2 className="text-3xl font-bold tracking-tight">Suppliers</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Vendors you buy stock from. Deactivated suppliers stay linked to past purchases.
        </p>
      </div>

      <div className="h-full flex-1 flex-col space-y-8 md:flex bg-card rounded-xl border border-border shadow-sm p-4">
        <Suspense fallback={<div>Loading suppliers...</div>}>
          <SupplierTable initialQueryString={initialQueryString} />
        </Suspense>
      </div>
    </div>
  );
}
