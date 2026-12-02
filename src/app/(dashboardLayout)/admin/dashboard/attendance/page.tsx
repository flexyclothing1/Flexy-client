import Attendance from "@/components/modules/Admin/Hrm/Attendance";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Attendance | Admin Dashboard",
};

export default function AttendancePage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Attendance</h2>
        <p className="mt-1 text-sm text-muted-foreground">Arriving after the official check-in time counts as late.</p>
      </div>
      <Attendance />
    </div>
  );
}
