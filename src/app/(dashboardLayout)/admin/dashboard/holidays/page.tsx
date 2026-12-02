import Holidays from "@/components/modules/Admin/Hrm/Holidays";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Leave & Holidays | Admin Dashboard",
};

export default function HolidaysPage() {
  return (
    <div className="flex-1 space-y-4 p-4 pt-6 md:p-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Leave & Holidays</h2>
        <p className="mt-1 text-sm text-muted-foreground">Request leave; approvers approve it.</p>
      </div>
      <Holidays />
    </div>
  );
}
