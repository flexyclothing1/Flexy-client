import PurchaseReturnForm from "@/components/modules/Admin/Purchase/PurchaseReturnForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "New Purchase Return | Admin Dashboard",
};

export default async function PurchaseReturnsAddPage({ searchParams }: { searchParams: Promise<{ purchaseId?: string }> }) {
  const { purchaseId } = await searchParams;
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">New Purchase Return</h2>
        <p className="mt-1 text-sm text-muted-foreground">The goods leave the warehouse.</p>
      </div>
      <PurchaseReturnForm purchaseId={purchaseId} />
    </div>
  );
}
