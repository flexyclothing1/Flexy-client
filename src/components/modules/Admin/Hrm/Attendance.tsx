"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { confirmAction } from "@/lib/confirmAction";
import { createAttendance, deleteAttendances, getAttendances, getHrmSettings, updateAttendance } from "@/services/erp.services";
import { IAttendance } from "@/types/erp.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DepartmentSelect, EmployeeSelect, useEmployeeOptions } from "../Erp/ErpSelects";
import { fmtCalendarDate, todayInput } from "../Erp/erpUtils";
import { Field, FormDialog } from "../Erp/FormDialog";
import { DateRangeBar } from "../Erp/ReportParts";
import { useErpList } from "../Erp/useErpList";
import { FilterSelect } from "../Purchase/PurchaseTable";

const useHrmTimes = () =>
  useQuery({ queryKey: ["hrm-settings"], queryFn: async () => (await getHrmSettings()).data, staleTime: 60_000 });

// Bulk entry: one date, many employees. Existing records for that day are skipped.
function AttendanceDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: settings } = useHrmTimes();
  const [departmentId, setDepartmentId] = useState("");
  const { data: employees = [] } = useEmployeeOptions(departmentId || undefined);
  const [date, setDate] = useState(todayInput());
  const [selected, setSelected] = useState<string[]>([]);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const officialIn = settings?.hrmCheckIn ?? "10:00";
  const inTime = checkIn || officialIn;

  const toggle = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const allSelected = employees.length > 0 && employees.every((e) => selected.includes(e.id));

  const save = async () => {
    if (selected.length === 0) return toast.error("Choose at least one employee");
    setSaving(true);
    try {
      const result = await createAttendance({ date, employeeIds: selected, checkIn: inTime, checkOut: checkOut || null, note: note.trim() || null });
      if (!result.success || !result.data) return toast.error(result.message);
      toast.success(
        `${result.data.created} saved${result.data.skipped ? `, ${result.data.skipped} skipped (already recorded for this day)` : ""}`,
      );
      void queryClient.invalidateQueries({ queryKey: ["attendances"] });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title="Record attendance" saving={saving} onSubmit={save} wide>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Check-in" hint={`Late after ${officialIn}`}>
          <Input type="time" value={inTime} onChange={(e) => setCheckIn(e.target.value)} />
        </Field>
        <Field label="Check-out">
          <Input type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </Field>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="w-56">
          <DepartmentSelect value={departmentId} onChange={setDepartmentId} allowAll className="h-9" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={(e) => setSelected(e.target.checked ? employees.map((x) => x.id) : [])}
          />
          Select all ({employees.length})
        </label>
      </div>
      <div className="grid max-h-56 gap-1 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2">
        {employees.length === 0 && <p className="p-2 text-sm text-muted-foreground">No active employees.</p>}
        {employees.map((e) => (
          <label key={e.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-accent">
            <input type="checkbox" checked={selected.includes(e.id)} onChange={() => toggle(e.id)} />
            {e.name} <span className="text-xs text-muted-foreground">· {e.department.name}</span>
          </label>
        ))}
      </div>
      <Field label="Note">
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}

function EditAttendanceDialog({ row, onClose }: { row: IAttendance; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [checkIn, setCheckIn] = useState(row.checkIn);
  const [checkOut, setCheckOut] = useState(row.checkOut ?? "");
  const [note, setNote] = useState(row.note ?? "");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const result = await updateAttendance(row.id, { checkIn, checkOut: checkOut || null, note: note.trim() || null });
      if (!result.success) return toast.error(result.message);
      toast.success("Attendance updated");
      void queryClient.invalidateQueries({ queryKey: ["attendances"] });
      onClose();
    } finally {
      setSaving(false);
    }
  };
  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={`${row.employee.name} · ${fmtCalendarDate(row.date)}`}
      description="Status is recalculated from the check-in time."
      saving={saving}
      onSubmit={save}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Check-in">
          <Input type="time" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
        </Field>
        <Field label="Check-out">
          <Input type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
        </Field>
      </div>
      <Field label="Note">
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}

export default function Attendance() {
  const queryClient = useQueryClient();
  const [range, setRange] = useState({ from: todayInput(), to: todayInput() });
  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<IAttendance | null>(null);
  const { tableProps } = useErpList("attendances", getAttendances, { ...range, employeeId, departmentId, status }, {
    searchPlaceholder: "Search employee or note...",
    pageSize: 20,
  });

  const columns: ColumnDef<IAttendance>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="whitespace-nowrap text-xs">{fmtCalendarDate(row.original.date)}</span> },
    {
      id: "employee",
      header: "Employee",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.employee.name}</p>
          <p className="text-xs text-muted-foreground">{row.original.employee.department.name}</p>
        </div>
      ),
    },
    { accessorKey: "checkIn", header: "Check-in" },
    { accessorKey: "checkOut", header: "Check-out", cell: ({ row }) => row.original.checkOut ?? "—" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) =>
        row.original.status === "PRESENT" ? (
          <Badge variant="outline" className="border-green-200 bg-green-500/10 text-green-600">
            Present
          </Badge>
        ) : (
          <Badge variant="outline" className="border-amber-200 bg-amber-500/10 text-amber-600">
            Late
          </Badge>
        ),
    },
    { id: "by", header: "Recorded by", cell: ({ row }) => <span className="text-xs">{row.original.createdBy?.name ?? "—"}</span> },
  ];

  return (
    <div className="space-y-3">
      <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })}>
        <div className="w-48">
          <DepartmentSelect value={departmentId} onChange={setDepartmentId} allowAll className="h-9" />
        </div>
        <div className="w-52">
          <EmployeeSelect value={employeeId} onChange={setEmployeeId} allowAll className="h-9" />
        </div>
        <FilterSelect
          value={status}
          onChange={setStatus}
          all="Any status"
          options={[
            { value: "PRESENT", label: "Present" },
            { value: "LATE", label: "Late" },
          ]}
        />
      </DateRangeBar>
      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No attendance in this period."
        actions={{
          onEdit: (a) => setEditing(a),
          onDelete: async (a) => {
            if (!(await confirmAction({ title: `Delete attendance of ${a.employee.name}?`, confirmText: "Delete" }))) return;
            const result = await deleteAttendances([a.id]);
            if (!result.success) return toast.error(result.message);
            toast.success("Attendance deleted");
            void queryClient.invalidateQueries({ queryKey: ["attendances"] });
          },
        }}
        toolbarAction={
          <Button size="sm" className="gap-1.5 shadow-md" onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Record Attendance
          </Button>
        }
      />
      {adding && <AttendanceDialog onClose={() => setAdding(false)} />}
      {editing && <EditAttendanceDialog row={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
