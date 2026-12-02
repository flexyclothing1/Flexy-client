import Payroll from "@/components/modules/Admin/Hrm/Payroll";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Payroll | Admin Dashboard",
};

export default function PayrollPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Payroll</h2>
        <p className="mt-1 text-sm text-muted-foreground">Salary payments, debited from a money account.</p>
      </div>
      <Payroll />
    </div>
  );
}
