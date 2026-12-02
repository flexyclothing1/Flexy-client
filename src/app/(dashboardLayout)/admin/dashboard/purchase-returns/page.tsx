import PurchaseReturnTable from "@/components/modules/Admin/Purchase/PurchaseReturnTable";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Purchase Returns | Admin Dashboard",
};

export default function PurchaseReturnsPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Purchase Returns</h2>
        <p className="mt-1 text-sm text-muted-foreground">Goods sent back to suppliers: refunded in cash or adjusted against their due.</p>
      </div>
      <PurchaseReturnTable />
    </div>
  );
}
