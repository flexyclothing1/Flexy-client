import PurchaseReturnForm from "@/components/modules/Admin/Purchase/PurchaseReturnForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Edit Purchase Return | Admin Dashboard",
};

export default async function PurchaseReturnsDetailEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Edit Purchase Return</h2>
        <p className="mt-1 text-sm text-muted-foreground">Saving undoes the old stock and refund, then applies the new values.</p>
      </div>
      <PurchaseReturnForm id={id} />
    </div>
  );
}
