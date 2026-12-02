"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { confirmAction } from "@/lib/confirmAction";
import { usePermissions } from "@/providers/PermissionProvider";
import { createAccount, deleteAccount, getAccounts, makeDefaultAccount, updateAccount } from "@/services/erp.services";
import { IMoneyAccount } from "@/types/erp.types";
import { useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { formatTaka } from "../Erp/erpUtils";
import { Field, FormDialog } from "../Erp/FormDialog";
import { useErpList } from "../Erp/useErpList";

function AccountFormDialog({ account, onClose }: { account: IMoneyAccount | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [accountNo, setAccountNo] = useState(account?.accountNo ?? "");
  const [name, setName] = useState(account?.name ?? "");
  const [initialBalance, setInitialBalance] = useState(account ? String(Number(account.initialBalance)) : "0");
  const [note, setNote] = useState(account?.note ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!accountNo.trim() || !name.trim()) return toast.error("Account number and name are required");
    setSaving(true);
    try {
      const payload = {
        accountNo: accountNo.trim(),
        name: name.trim(),
        initialBalance: Number(initialBalance) || 0,
        note: note.trim() || null,
      };
      const result = account ? await updateAccount(account.id, payload) : await createAccount(payload);
      if (!result.success) return toast.error(result.message);
      toast.success(account ? "Account updated" : "Account created");
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={account ? "Edit account" : "New money account"}
      description="A cash drawer, bank account or mobile wallet that money moves in and out of."
      saving={saving}
      onSubmit={save}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Account number *">
          <Input value={accountNo} onChange={(e) => setAccountNo(e.target.value)} placeholder="e.g. CASH-001" />
        </Field>
        <Field label="Name *">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. City Bank" />
        </Field>
      </div>
      <Field
        label="Opening balance"
        hint={account ? "Changing it re-posts the opening entry; the balance moves by the difference." : "Money already in the account today."}
      >
        <Input type="number" min="0" step="any" value={initialBalance} onChange={(e) => setInitialBalance(e.target.value)} />
      </Field>
      <Field label="Note">
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}

export default function AccountsManager() {
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<IMoneyAccount | null | "new">(null);
  const { tableProps, rows } = useErpList("accounts", getAccounts, { isActive: showInactive ? "false" : "true" }, {
    searchPlaceholder: "Search name or account number...",
  });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["accounts"] });

  const run = async (fn: () => Promise<{ success: boolean; message: string }>, done: string) => {
    const result = await fn();
    if (!result.success) return toast.error(result.message);
    toast.success(done);
    refresh();
  };

  const columns: ColumnDef<IMoneyAccount>[] = [
    {
      accessorKey: "name",
      header: "Account",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold">{row.original.name}</span>
          {row.original.isDefault && (
            <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
              Default
            </Badge>
          )}
        </div>
      ),
    },
    { accessorKey: "accountNo", header: "Account no.", cell: ({ row }) => <span className="font-mono text-xs">{row.original.accountNo}</span> },
    { accessorKey: "initialBalance", header: "Opening", cell: ({ row }) => formatTaka(row.original.initialBalance) },
    {
      accessorKey: "balance",
      header: "Balance",
      cell: ({ row }) => (
        <span className={Number(row.original.balance) < 0 ? "font-bold text-red-600" : "font-bold"}>{formatTaka(row.original.balance)}</span>
      ),
    },
    { accessorKey: "note", header: "Note", cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.note || "—"}</span> },
  ];

  const manage = can("account.manage");
  const total = rows.reduce((s, a) => s + Number(a.balance), 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 p-3 text-sm">
        <span>
          Total balance on this page: <strong className="text-primary">{formatTaka(total)}</strong>
        </span>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Show inactive accounts
        </label>
      </div>
      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No accounts yet. Add your cash drawer and bank accounts first."
        actions={
          manage
            ? {
                onEdit: (a) => setEditing(a),
                extra: [
                  {
                    label: "Make default",
                    hidden: (a) => a.isDefault || !a.isActive,
                    onClick: (a) => run(() => makeDefaultAccount(a.id), `${a.name} is now the default account`),
                  },
                  {
                    label: "Reactivate",
                    hidden: (a) => a.isActive,
                    onClick: (a) => run(() => updateAccount(a.id, { isActive: true }), "Account reactivated"),
                  },
                ],
                onDelete: async (a) => {
                  if (!a.isActive) return;
                  const ok = await confirmAction({
                    title: `Deactivate "${a.name}"?`,
                    text: "It disappears from forms. Its history and balance stay in reports.",
                    confirmText: "Deactivate",
                  });
                  if (ok) await run(() => deleteAccount(a.id), "Account deactivated");
                },
              }
            : undefined
        }
        toolbarAction={
          manage && (
            <Button size="sm" className="gap-1.5 shadow-md" onClick={() => setEditing("new")}>
              <Plus className="size-4" /> New Account
            </Button>
          )
        }
      />
      {editing && <AccountFormDialog account={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
