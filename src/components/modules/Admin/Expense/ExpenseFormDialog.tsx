"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createExpense, getMyExpenseCategories, updateExpense } from "@/services/expense.services";
import { IExpense } from "@/types/expense.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AccountSelect, useDefaultAccountId } from "../Erp/ErpSelects";
import { toDateInput, todayInput } from "../Erp/erpUtils";
import { Field, FormDialog } from "../Erp/FormDialog";
import WarehouseSelect from "../Inventory/WarehouseSelect";

// Every expense is paid out of a money account (debited in the ledger)
export default function ExpenseFormDialog({ expense, onClose }: { expense: IExpense | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const defaultAccountId = useDefaultAccountId();
  const [categoryId, setCategoryId] = useState(expense?.categoryId ?? "");
  const [name, setName] = useState(expense?.name ?? "");
  const [amount, setAmount] = useState(expense ? String(Number(expense.amount)) : "");
  const [date, setDate] = useState(expense ? toDateInput(expense.date) : todayInput());
  const [accountId, setAccountId] = useState(expense?.accountId ?? "");
  const [warehouseId, setWarehouseId] = useState(expense?.warehouseId ?? "");
  const [note, setNote] = useState(expense?.note ?? "");
  const [saving, setSaving] = useState(false);

  const { data: categoryResponse } = useQuery({
    queryKey: ["expense-categories", "active"],
    queryFn: () => getMyExpenseCategories({ isActive: "true", limit: "200" }),
  });
  const categories = categoryResponse?.data ?? [];

  const save = async () => {
    if (!categoryId) return toast.error("Choose a category");
    if (!name.trim()) return toast.error("Enter a name");
    if (!(Number(amount) > 0)) return toast.error("Enter an amount above 0");
    const account = accountId || defaultAccountId;
    if (!account) return toast.error("Create a money account first (Accounting > Accounts)");

    setSaving(true);
    try {
      const payload = {
        categoryId,
        name: name.trim(),
        amount: Number(amount),
        date,
        accountId: account,
        warehouseId: warehouseId || null,
        note: note.trim() || null,
      };
      const result = expense ? await updateExpense(expense.id, payload) : await createExpense(payload);
      if (!result.success) return toast.error(result.message);
      toast.success(expense ? "Expense updated" : "Expense added");
      void queryClient.invalidateQueries({ queryKey: ["expenses"] });
      void queryClient.invalidateQueries({ queryKey: ["expense-report-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["accounts"] });
      onClose();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={expense ? `Edit expense ${expense.referenceNo}` : "Add expense"} saving={saving} onSubmit={save}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Category *">
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Name *">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Electricity bill" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount *">
          <Input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Paid from account *">
          <AccountSelect value={accountId || defaultAccountId} onChange={setAccountId} />
        </Field>
      </div>
      <Field label="Warehouse" hint="Optional: counts this expense in that warehouse's reports.">
        <WarehouseSelect value={warehouseId} onChange={setWarehouseId} allowAll placeholder="None" />
      </Field>
      <Field label="Note">
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}
