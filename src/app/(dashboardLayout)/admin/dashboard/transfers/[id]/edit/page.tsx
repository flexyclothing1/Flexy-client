import TransferForm from "@/components/modules/Admin/Inventory/Transfer/TransferForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Edit Transfer | Admin Dashboard",
  description: "Change a stock transfer",
};

export default async function EditTransferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Edit Transfer</h2>
        <p className="text-muted-foreground text-sm mt-1">
          Saving undoes the old stock movements and applies the new lines and status.
        </p>
      </div>
      <TransferForm id={id} />
    </div>
  );
}
