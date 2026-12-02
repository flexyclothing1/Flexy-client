"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { confirmAction } from "@/lib/confirmAction";
import { createMoneyTransfer, deleteMoneyTransfer, getMoneyTransfers, updateMoneyTransfer } from "@/services/erp.services";
import { IMoneyTransfer } from "@/types/erp.types";
import { useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { ArrowRight, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AccountSelect } from "../Erp/ErpSelects";
import { fmtDate, formatTaka, toDateInput, todayInput } from "../Erp/erpUtils";
import { Field, FormDialog } from "../Erp/FormDialog";
import { DateRangeBar } from "../Erp/ReportParts";
import { useErpList } from "../Erp/useErpList";

function TransferDialog({ transfer, onClose }: { transfer: IMoneyTransfer | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState(transfer ? toDateInput(transfer.date) : todayInput());
  const [fromId, setFromId] = useState(transfer?.fromAccountId ?? "");
  const [toId, setToId] = useState(transfer?.toAccountId ?? "");
  const [amount, setAmount] = useState(transfer ? String(Number(transfer.amount)) : "");
  const [note, setNote] = useState(transfer?.note ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!fromId || !toId) return toast.error("Choose both accounts");
    if (fromId === toId) return toast.error("Choose two different accounts");
    if (!(Number(amount) > 0)) return toast.error("Enter an amount above 0");
    setSaving(true);
    try {
      const payload = { date, fromAccountId: fromId, toAccountId: toId, amount: Number(amount), note: note.trim() || null };
      const result = transfer ? await updateMoneyTransfer(transfer.id, payload) : await createMoneyTransfer(payload);
      if (!result.success) return toast.error(result.message);
      toast.success(transfer ? "Transfer updated" : "Transfer saved");
      void queryClient.invalidateQueries({ queryKey: ["money-transfers"] });
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={transfer ? "Edit money transfer" : "Transfer money"} saving={saving} onSubmit={save}>
      <Field label="Date">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="From account *">
        <AccountSelect value={fromId} onChange={setFromId} />
      </Field>
      <Field label="To account *">
        <AccountSelect value={toId} onChange={setToId} excludeId={fromId} />
      </Field>
      <Field label="Amount *">
        <Input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <Field label="Note">
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}

export default function MoneyTransfers() {
  const queryClient = useQueryClient();
  const [range, setRange] = useState({ from: "", to: "" });
  const [accountId, setAccountId] = useState("");
  const [editing, setEditing] = useState<IMoneyTransfer | null | "new">(null);
  const { tableProps } = useErpList("money-transfers", getMoneyTransfers, { ...range, accountId }, {
    searchPlaceholder: "Search reference or note...",
  });

  const columns: ColumnDef<IMoneyTransfer>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="whitespace-nowrap text-xs">{fmtDate(row.original.date)}</span> },
    { accessorKey: "referenceNo", header: "Reference", cell: ({ row }) => <span className="font-mono text-xs font-bold">{row.original.referenceNo}</span> },
    {
      id: "route",
      header: "From → To",
      cell: ({ row }) => (
        <span className="flex items-center gap-1.5 text-sm">
          {row.original.fromAccount.name}
          <ArrowRight className="size-3.5 text-muted-foreground" />
          {row.original.toAccount.name}
        </span>
      ),
    },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="font-semibold">{formatTaka(row.original.amount)}</span> },
    { accessorKey: "note", header: "Note", cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.note || "—"}</span> },
    { id: "by", header: "By", cell: ({ row }) => <span className="text-xs">{row.original.createdBy?.name ?? "—"}</span> },
  ];

  return (
    <div className="space-y-3">
      <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })}>
        <div className="w-60">
          <AccountSelect value={accountId} onChange={setAccountId} allowAll showBalance={false} className="h-9" />
        </div>
      </DateRangeBar>
      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No money transfers yet."
        actions={{
          onEdit: (t) => setEditing(t),
          onDelete: async (t) => {
            const ok = await confirmAction({ title: `Delete ${t.referenceNo}?`, text: "Both account postings are undone.", confirmText: "Delete" });
            if (!ok) return;
            const result = await deleteMoneyTransfer(t.id);
            if (!result.success) return toast.error(result.message);
            toast.success("Transfer deleted");
            void queryClient.invalidateQueries({ queryKey: ["money-transfers"] });
            void queryClient.invalidateQueries({ queryKey: ["accounts"] });
          },
        }}
        toolbarAction={
          <Button size="sm" className="gap-1.5 shadow-md" onClick={() => setEditing("new")}>
            <Plus className="size-4" /> Transfer Money
          </Button>
        }
      />
      {editing && <TransferDialog transfer={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
