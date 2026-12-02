import { PurchaseReports } from "@/components/modules/Admin/ErpReport/ErpReports";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Purchase Reports | Admin Dashboard",
};

export default function ErpReportsPurchasePage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Purchase Reports</h2>
      </div>
      <PurchaseReports />
    </div>
  );
}
