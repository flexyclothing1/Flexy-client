import Departments from "@/components/modules/Admin/Hrm/Departments";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Departments | Admin Dashboard",
};

export default function DepartmentsPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Departments</h2>
      </div>
      <Departments />
    </div>
  );
}
