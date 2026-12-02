import { ProfitLossReport } from "@/components/modules/Admin/ErpReport/ErpReports";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profit & Loss (ERP) | Admin Dashboard",
};

export default function ErpReportsProfitLossPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Profit & Loss (ERP)</h2>
        <p className="mt-1 text-sm text-muted-foreground">Sales, purchases, returns, expenses, payroll and cash, for a date range.</p>
      </div>
      <ProfitLossReport />
    </div>
  );
}
