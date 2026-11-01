import TransferForm from "@/components/modules/Admin/Inventory/Transfer/TransferForm";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "New Transfer | Admin Dashboard",
  description: "Move stock between warehouses",
};

export default function AddTransferPage() {
  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <h2 className="text-3xl font-bold tracking-tight">New Transfer</h2>
      <TransferForm />
    </div>
  );
}
