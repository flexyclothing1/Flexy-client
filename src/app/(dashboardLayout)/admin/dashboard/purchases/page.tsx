import PurchaseTable from "@/components/modules/Admin/Purchase/PurchaseTable";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Purchases | Admin Dashboard",
};

export default function PurchasesPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Purchases</h2>
        <p className="mt-1 text-sm text-muted-foreground">Stock bought from suppliers. Received stock goes into the warehouse.</p>
      </div>
      <PurchaseTable />
    </div>
  );
}
