import { DueReport } from "@/components/modules/Admin/ErpReport/ErpReports";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Purchase Due Report | Admin Dashboard",
};

export default function ErpReportsDuePage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Purchase Due Report</h2>
        <p className="mt-1 text-sm text-muted-foreground">Purchases not fully paid yet.</p>
      </div>
      <DueReport />
    </div>
  );
}
