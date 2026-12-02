import { BalanceSheet } from "@/components/modules/Admin/Accounting/AccountReports";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Balance Sheet | Admin Dashboard",
};

export default function BalanceSheetPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Balance Sheet</h2>
        <p className="mt-1 text-sm text-muted-foreground">Money in (credit), money out (debit) and balance per account, from the ledger.</p>
      </div>
      <BalanceSheet />
    </div>
  );
}
