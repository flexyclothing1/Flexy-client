import { HrmSettings } from "@/components/modules/Admin/Hrm/Payroll";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "HRM Settings | Admin Dashboard",
};

export default function HrmSettingsPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">HRM Settings</h2>
      </div>
      <HrmSettings />
    </div>
  );
}
