"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { confirmAction } from "@/lib/confirmAction";
import { addPurchasePayment, deletePurchasePayment, getPurchasePayments, updatePurchasePayment } from "@/services/erp.services";
import { IPayment, PaymentMethod } from "@/types/erp.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AccountSelect, PaymentMethodSelect, useDefaultAccountId } from "../Erp/ErpSelects";
import { fmtDate, formatTaka, n, PAYMENT_METHODS, toDateInput, todayInput } from "../Erp/erpUtils";
import { Field, FormDialog } from "../Erp/FormDialog";
import { SimpleTable } from "../Erp/ReportParts";

export interface PaymentTarget {
  id: string;
  referenceNo: string;
  grandTotal: string | number;
  paidAmount: string | number;
}

const invalidate = (queryClient: ReturnType<typeof useQueryClient>) => {
  void queryClient.invalidateQueries({ queryKey: ["purchases"] });
  void queryClient.invalidateQueries({ queryKey: ["purchase-payments"] });
  void queryClient.invalidateQueries({ queryKey: ["accounts"] });
  void queryClient.invalidateQueries({ queryKey: ["supplier"] });
};

// Add a payment (payment = null) or edit one
export function PaymentDialog({ purchase, payment, onClose }: { purchase: PaymentTarget; payment: IPayment | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const defaultAccountId = useDefaultAccountId();
  const due = n(purchase.grandTotal) - n(purchase.paidAmount) + (payment ? n(payment.amount) : 0);
  const [date, setDate] = useState(payment ? toDateInput(payment.date) : todayInput());
  const [amount, setAmount] = useState(payment ? String(n(payment.amount)) : String(Math.max(due, 0)));
  const [paying, setPaying] = useState("");
  const [accountId, setAccountId] = useState(payment?.accountId ?? "");
  const [method, setMethod] = useState<PaymentMethod>(payment?.method ?? "CASH");
  const [chequeNo, setChequeNo] = useState(payment?.chequeNo ?? "");
  const [note, setNote] = useState(payment?.note ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const value = n(amount);
    if (!(value > 0)) return toast.error("Enter an amount above 0");
    if (value > due + 0.001) return toast.error(`The amount is more than the due (${formatTaka(due)})`);
    const account = accountId || defaultAccountId;
    if (!account) return toast.error("Create a money account first");
    setSaving(true);
    try {
      const payload = {
        date,
        amount: value,
        ...(paying && { payingAmount: n(paying) }),
        accountId: account,
        method,
        chequeNo: method === "CHEQUE" ? chequeNo.trim() || null : null,
        note: note.trim() || null,
      };
      const result = payment ? await updatePurchasePayment(payment.id, payload) : await addPurchasePayment(purchase.id, payload);
      if (!result.success) return toast.error(result.message);
      toast.success(payment ? "Payment updated" : "Payment added");
      invalidate(queryClient);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={payment ? `Edit payment ${payment.reference}` : `Pay for ${purchase.referenceNo}`}
      description={`Grand total ${formatTaka(purchase.grandTotal)} · payable now ${formatTaka(due)}`}
      saving={saving}
      onSubmit={save}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Amount *">
          <Input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Paying amount" hint={paying && n(paying) > n(amount) ? `Change: ${formatTaka(n(paying) - n(amount))}` : "Cash handed over (optional)"}>
          <Input type="number" min="0" step="any" value={paying} onChange={(e) => setPaying(e.target.value)} />
        </Field>
        <Field label="Method">
          <PaymentMethodSelect value={method} onChange={setMethod} />
        </Field>
      </div>
      <Field label="Paid from account *">
        <AccountSelect value={accountId || defaultAccountId} onChange={setAccountId} />
      </Field>
      {method === "CHEQUE" && (
        <Field label="Cheque number">
          <Input value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} />
        </Field>
      )}
      <Field label="Note">
        <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}

// Payments of one purchase, with edit and delete
export function PaymentsListDialog({ purchase, onClose }: { purchase: PaymentTarget; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<IPayment | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["purchase-payments", purchase.id],
    queryFn: () => getPurchasePayments(purchase.id),
  });
  const payments = data?.data ?? [];

  const remove = async (p: IPayment) => {
    const ok = await confirmAction({ title: `Delete payment ${p.reference}?`, text: "The money goes back into the account.", confirmText: "Delete" });
    if (!ok) return;
    const result = await deletePurchasePayment(p.id);
    if (!result.success) return toast.error(result.message);
    toast.success("Payment deleted");
    invalidate(queryClient);
  };

  // Use fresh totals after an edit
  const paid = payments.reduce((s, p) => s + n(p.amount), 0);
  const target = { ...purchase, paidAmount: paid };

  return (
    <>
      <Dialog open={!editing} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Payments of {purchase.referenceNo}</DialogTitle>
          </DialogHeader>
          <SimpleTable
            isLoading={isLoading}
            rows={payments}
            rowKey={(p) => p.id}
            empty="No payments yet."
            minWidth={560}
            columns={[
              { header: "Date", cell: (p) => <span className="text-xs">{fmtDate(p.date)}</span> },
              { header: "Reference", cell: (p) => <span className="font-mono text-xs">{p.reference}</span> },
              { header: "Account", cell: (p) => p.account.name },
              { header: "Method", cell: (p) => PAYMENT_METHODS[p.method] + (p.chequeNo ? ` #${p.chequeNo}` : "") },
              { header: "Amount", align: "right", cell: (p) => <span className="font-semibold">{formatTaka(p.amount)}</span> },
              {
                header: " ",
                align: "right",
                cell: (p) => (
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => setEditing(p)} aria-label="Edit payment">
                      <Pencil className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => remove(p)} aria-label="Delete payment">
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ),
              },
            ]}
          />
          <p className="text-right text-sm">
            Paid {formatTaka(paid)} of {formatTaka(purchase.grandTotal)} · due{" "}
            <strong>{formatTaka(n(purchase.grandTotal) - paid)}</strong>
          </p>
        </DialogContent>
      </Dialog>
      {editing && <PaymentDialog purchase={target} payment={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
