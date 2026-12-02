import Employees from "@/components/modules/Admin/Hrm/Employees";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Employees | Admin Dashboard",
};

export default function EmployeesPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Employees</h2>
        <p className="mt-1 text-sm text-muted-foreground">Staff records. An employee can also get a dashboard login.</p>
      </div>
      <Employees />
    </div>
  );
}
