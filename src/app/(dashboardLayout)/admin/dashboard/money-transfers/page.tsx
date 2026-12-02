import MoneyTransfers from "@/components/modules/Admin/Accounting/MoneyTransfers";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Money Transfers | Admin Dashboard",
};

export default function MoneyTransfersPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Money Transfers</h2>
        <p className="mt-1 text-sm text-muted-foreground">Move money between accounts.</p>
      </div>
      <MoneyTransfers />
    </div>
  );
}
