import StockMovementReport from "@/components/modules/Admin/Inventory/StockMovementReport";
import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Stock Movements | Admin Dashboard",
  description: "Stock card: every movement of a product with a running balance",
};

export default function StockMovementsPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Stock Movements</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Every sale, return, transfer and adjustment of a product, with the running balance.
        </p>
      </div>
      <Suspense fallback={<div>Loading...</div>}>
        <StockMovementReport />
      </Suspense>
    </div>
  );
}
