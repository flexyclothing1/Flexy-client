import PurchaseForm from "@/components/modules/Admin/Purchase/PurchaseForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Edit Purchase | Admin Dashboard",
};

export default async function PurchasesDetailEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Edit Purchase</h2>
        <p className="mt-1 text-sm text-muted-foreground">Saving undoes the old stock and applies the new lines and status.</p>
      </div>
      <PurchaseForm id={id} />
    </div>
  );
}
