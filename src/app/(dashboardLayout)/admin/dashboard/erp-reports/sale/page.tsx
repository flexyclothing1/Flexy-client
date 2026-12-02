import { SaleReports } from "@/components/modules/Admin/ErpReport/ErpReports";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sale Reports | Admin Dashboard",
};

export default function ErpReportsSalePage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Sale Reports</h2>
      </div>
      <SaleReports />
    </div>
  );
}
