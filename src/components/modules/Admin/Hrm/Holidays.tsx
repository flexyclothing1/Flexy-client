"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { confirmAction } from "@/lib/confirmAction";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/providers/PermissionProvider";
import { approveHoliday, deleteHoliday, getHolidays, getMyHolidays, saveHoliday } from "@/services/erp.services";
import { IHoliday } from "@/types/erp.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { fmtCalendarDate, thisMonthInput, todayInput } from "../Erp/erpUtils";
import { Field, FormDialog } from "../Erp/FormDialog";
import { Panel, Tabs } from "../Erp/ReportParts";
import { useErpList } from "../Erp/useErpList";
import { FilterSelect } from "../Purchase/PurchaseTable";

const calendarInput = (iso: string) => iso.slice(0, 10);

function HolidayDialog({ holiday, onClose }: { holiday: IHoliday | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [fromDate, setFromDate] = useState(holiday ? calendarInput(holiday.fromDate) : todayInput());
  const [toDate, setToDate] = useState(holiday ? calendarInput(holiday.toDate) : todayInput());
  const [note, setNote] = useState(holiday?.note ?? "");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (toDate < fromDate) return toast.error("The end date is before the start date");
    setSaving(true);
    try {
      const result = await saveHoliday({ fromDate, toDate, note: note.trim() || null }, holiday?.id);
      if (!result.success || !result.data) return toast.error(result.message);
      toast.success(result.data.isApproved ? "Leave saved and approved" : "Leave request sent for approval");
      void queryClient.invalidateQueries({ queryKey: ["holidays"] });
      onClose();
    } finally {
      setSaving(false);
    }
  };
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={holiday ? "Edit leave request" : "Request leave"} saving={saving} onSubmit={save}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="From">
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </Field>
        <Field label="To">
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </Field>
      </div>
      <Field label="Reason">
        <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}

function Requests() {
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const approver = can("holiday.approve");
  const [isApproved, setIsApproved] = useState("");
  const [editing, setEditing] = useState<IHoliday | null | "new">(null);
  const { tableProps } = useErpList("holidays", getHolidays, { isApproved }, { searchPlaceholder: "Search name or reason..." });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["holidays"] });

  const columns: ColumnDef<IHoliday>[] = [
    { id: "user", header: "Requested by", cell: ({ row }) => <span className="font-medium">{row.original.user.name}</span> },
    {
      id: "range",
      header: "Dates",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-sm">
          {fmtCalendarDate(row.original.fromDate)} – {fmtCalendarDate(row.original.toDate)}
        </span>
      ),
    },
    { accessorKey: "note", header: "Reason", cell: ({ row }) => <span className="text-xs">{row.original.note || "—"}</span> },
    {
      accessorKey: "isApproved",
      header: "Status",
      cell: ({ row }) =>
        row.original.isApproved ? (
          <Badge variant="outline" className="border-green-200 bg-green-500/10 text-green-600">
            Approved{row.original.approvedBy ? ` by ${row.original.approvedBy.name}` : ""}
          </Badge>
        ) : (
          <Badge variant="outline" className="border-amber-200 bg-amber-500/10 text-amber-600">
            Pending
          </Badge>
        ),
    },
  ];

  return (
    <div className="space-y-3">
      <FilterSelect
        value={isApproved}
        onChange={setIsApproved}
        all="All requests"
        options={[
          { value: "false", label: "Pending" },
          { value: "true", label: "Approved" },
        ]}
      />
      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No leave requests."
        actions={{
          onEdit: (h) => (h.isApproved && !approver ? toast.info("An approved leave can't be changed") : setEditing(h)),
          extra: approver
            ? [
                {
                  label: "Approve",
                  hidden: (h) => h.isApproved,
                  onClick: async (h) => {
                    const result = await approveHoliday(h.id);
                    if (!result.success) return toast.error(result.message);
                    toast.success("Leave approved; the requester is emailed");
                    refresh();
                  },
                },
              ]
            : [],
          onDelete: async (h) => {
            if (!(await confirmAction({ title: "Delete this leave request?", confirmText: "Delete" }))) return;
            const result = await deleteHoliday(h.id);
            if (!result.success) return toast.error(result.message);
            toast.success("Leave request deleted");
            refresh();
          },
        }}
        toolbarAction={
          <Button size="sm" className="gap-1.5 shadow-md" onClick={() => setEditing("new")}>
            <Plus className="size-4" /> Request Leave
          </Button>
        }
      />
      {editing && <HolidayDialog holiday={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

// Month calendar of the signed-in user's approved leave days
function MyHolidays() {
  const [month, setMonth] = useState(thisMonthInput());
  const { data } = useQuery({ queryKey: ["holidays", "my", month], queryFn: () => getMyHolidays(month) });
  const approved = new Set(data?.data?.approvedDays ?? []);

  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = first.getUTCDay(); // Sunday = 0
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const shift = (delta: number) => {
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonth(d.toISOString().slice(0, 7));
  };

  return (
    <Panel
      title={first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })}
      action={
        <div className="flex gap-1">
          <Button variant="outline" size="icon" className="size-8" onClick={() => shift(-1)} aria-label="Previous month">
            <ChevronLeft className="size-4" />
          </Button>
          <Button variant="outline" size="icon" className="size-8" onClick={() => shift(1)} aria-label="Next month">
            <ChevronRight className="size-4" />
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-1 font-semibold text-muted-foreground">
            {d}
          </div>
        ))}
        {cells.map((day, i) => {
          const key = day ? `${month}-${String(day).padStart(2, "0")}` : `blank-${i}`;
          const onLeave = day !== null && approved.has(key);
          return (
            <div
              key={key}
              className={cn(
                "flex h-12 items-center justify-center rounded-md border text-sm",
                !day && "border-transparent",
                onLeave && "border-green-300 bg-green-500/15 font-bold text-green-700 dark:text-green-400",
              )}
            >
              {day}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">Green days are approved leave. {approved.size} day(s) this month.</p>
    </Panel>
  );
}

export default function Holidays() {
  const [tab, setTab] = useState<"requests" | "my">("requests");
  return (
    <div className="space-y-4">
      <Tabs
        tabs={[
          { value: "requests", label: "Leave requests" },
          { value: "my", label: "My holidays" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "requests" ? <Requests /> : <MyHolidays />}
    </div>
  );
}
