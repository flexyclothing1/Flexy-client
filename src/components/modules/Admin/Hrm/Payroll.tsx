"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { confirmAction } from "@/lib/confirmAction";
import { deletePayroll, getHrmSettings, getPayrolls, savePayroll, updateHrmSettings } from "@/services/erp.services";
import { IPayroll, PaymentMethod } from "@/types/erp.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AccountSelect,
  DepartmentSelect,
  EmployeeSelect,
  PaymentMethodSelect,
  useDefaultAccountId,
  useEmployeeOptions,
} from "../Erp/ErpSelects";
import { fmtDate, formatTaka, n, PAYMENT_METHODS, thisMonthInput, toDateInput, todayInput } from "../Erp/erpUtils";
import { Field, FormDialog } from "../Erp/FormDialog";
import { Panel } from "../Erp/ReportParts";
import { useErpList } from "../Erp/useErpList";

function PayrollDialog({ payroll, onClose }: { payroll: IPayroll | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const defaultAccountId = useDefaultAccountId();
  const { data: employees = [] } = useEmployeeOptions();
  const [date, setDate] = useState(payroll ? toDateInput(payroll.date) : todayInput());
  const [month, setMonth] = useState(payroll?.month ?? thisMonthInput());
  const [employeeId, setEmployeeId] = useState(payroll?.employeeId ?? "");
  const [accountId, setAccountId] = useState(payroll?.accountId ?? "");
  const [amount, setAmount] = useState(payroll ? String(n(payroll.amount)) : "");
  const [method, setMethod] = useState<PaymentMethod>(payroll?.method ?? "CASH");
  const [note, setNote] = useState(payroll?.note ?? "");
  const [saving, setSaving] = useState(false);

  // Basic salary is the default amount
  const pickEmployee = (id: string) => {
    setEmployeeId(id);
    const salary = employees.find((e) => e.id === id)?.basicSalary;
    if (!payroll && salary) setAmount(String(n(salary)));
  };

  const save = async () => {
    if (!employeeId) return toast.error("Choose an employee");
    if (!(n(amount) > 0)) return toast.error("Enter an amount above 0");
    const account = accountId || defaultAccountId;
    if (!account) return toast.error("Create a money account first");
    setSaving(true);
    try {
      const result = await savePayroll(
        { date, month: month || null, employeeId, accountId: account, amount: n(amount), method, note: note.trim() || null },
        payroll?.id,
      );
      if (!result.success) return toast.error(result.message);
      toast.success(payroll ? "Payroll updated" : "Salary paid; a payslip is emailed to the employee");
      void queryClient.invalidateQueries({ queryKey: ["payrolls"] });
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={payroll ? `Edit ${payroll.referenceNo}` : "Pay salary"} saving={saving} onSubmit={save}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Payment date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Salary month">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </Field>
      </div>
      <Field label="Employee *">
        <EmployeeSelect value={employeeId} onChange={pickEmployee} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount *">
          <Input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Method">
          <PaymentMethodSelect value={method} onChange={setMethod} />
        </Field>
      </div>
      <Field label="Paid from account *">
        <AccountSelect value={accountId || defaultAccountId} onChange={setAccountId} />
      </Field>
      <Field label="Note">
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}

export default function Payroll() {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [editing, setEditing] = useState<IPayroll | null | "new">(null);
  const { tableProps, rows } = useErpList("payrolls", getPayrolls, { month, employeeId, departmentId }, {
    searchPlaceholder: "Search reference, employee or note...",
  });

  const columns: ColumnDef<IPayroll>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="whitespace-nowrap text-xs">{fmtDate(row.original.date)}</span> },
    { accessorKey: "referenceNo", header: "Reference", cell: ({ row }) => <span className="font-mono text-xs font-bold">{row.original.referenceNo}</span> },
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
    { accessorKey: "month", header: "Month", cell: ({ row }) => row.original.month ?? "—" },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="font-semibold">{formatTaka(row.original.amount)}</span> },
    { id: "account", header: "Account", cell: ({ row }) => <span className="text-xs">{row.original.account.name}</span> },
    { accessorKey: "method", header: "Method", cell: ({ row }) => PAYMENT_METHODS[row.original.method] },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label className="text-xs">Salary month</Label>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="h-9 w-44" />
        </div>
        <div className="w-48">
          <DepartmentSelect value={departmentId} onChange={setDepartmentId} allowAll className="h-9" />
        </div>
        <div className="w-52">
          <EmployeeSelect value={employeeId} onChange={setEmployeeId} allowAll className="h-9" />
        </div>
        <span className="ml-auto text-sm">
          Total on this page: <strong className="text-primary">{formatTaka(rows.reduce((s, p) => s + n(p.amount), 0))}</strong>
        </span>
      </div>
      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No payroll payments."
        actions={{
          onEdit: (p) => setEditing(p),
          onDelete: async (p) => {
            if (!(await confirmAction({ title: `Delete ${p.referenceNo}?`, text: "The money goes back into the account.", confirmText: "Delete" }))) return;
            const result = await deletePayroll(p.id);
            if (!result.success) return toast.error(result.message);
            toast.success("Payroll deleted");
            void queryClient.invalidateQueries({ queryKey: ["payrolls"] });
            void queryClient.invalidateQueries({ queryKey: ["accounts"] });
          },
        }}
        toolbarAction={
          <Button size="sm" className="gap-1.5 shadow-md" onClick={() => setEditing("new")}>
            <Plus className="size-4" /> Pay Salary
          </Button>
        }
      />
      {editing && <PayrollDialog payroll={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function HrmSettingsForm({ checkIn: initialIn, checkOut: initialOut }: { checkIn: string; checkOut: string }) {
  const queryClient = useQueryClient();
  const [checkIn, setCheckIn] = useState(initialIn);
  const [checkOut, setCheckOut] = useState(initialOut);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const result = await updateHrmSettings({ hrmCheckIn: checkIn, hrmCheckOut: checkOut });
      if (!result.success) return toast.error(result.message);
      toast.success("Working hours saved");
      void queryClient.invalidateQueries({ queryKey: ["hrm-settings"] });
    } finally {
      setSaving(false);
    }
  };
  return (
    <Panel title="Official working hours">
      <p className="text-sm text-muted-foreground">Employees checking in after the check-in time are marked late.</p>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Check-in">
          <Input type="time" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="w-40" />
        </Field>
        <Field label="Check-out">
          <Input type="time" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="w-40" />
        </Field>
        <Button onClick={save} disabled={saving}>
          {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
          Save
        </Button>
      </div>
    </Panel>
  );
}

export function HrmSettings() {
  const { data, isLoading } = useQuery({ queryKey: ["hrm-settings"], queryFn: getHrmSettings });
  if (isLoading) return <Loader2 className="mx-auto size-8 animate-spin text-primary" />;
  if (!data?.success || !data.data) return <p className="text-muted-foreground">{data?.message || "Could not load settings."}</p>;
  return <HrmSettingsForm checkIn={data.data.hrmCheckIn} checkOut={data.data.hrmCheckOut} />;
}
