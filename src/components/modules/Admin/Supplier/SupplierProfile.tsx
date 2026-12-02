"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { confirmAction } from "@/lib/confirmAction";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/providers/PermissionProvider";
import {
  deleteSupplier,
  getSupplierById,
  getSupplierLedger,
  updateSupplier,
} from "@/services/supplier.services";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  ArrowLeft,
  Factory,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Power,
  ReceiptText,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { getSupplierPayments } from "@/services/erp.services";
import { PAYMENT_METHODS } from "../Erp/erpUtils";
import { SimpleTable } from "../Erp/ReportParts";
import PurchaseReturnTable from "../Purchase/PurchaseReturnTable";
import PurchaseTable from "../Purchase/PurchaseTable";
import SupplierFormModal from "./SupplierFormModal";
import { formatTaka } from "./supplierColumns";

const TABS = ["Ledger", "Purchases", "Payments", "Returns"] as const;
type Tab = (typeof TABS)[number];

// Payments made to this supplier across all purchases
const PaymentsTab = ({ supplierId }: { supplierId: string }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["supplier", supplierId, "payments"],
    queryFn: () => getSupplierPayments(supplierId, { limit: "200" }),
  });
  const payments = data?.data ?? [];
  if (!isLoading && payments.length === 0) {
    return (
      <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-center">
        <ReceiptText className="size-6 text-muted-foreground" />
        <p className="font-semibold">No payments yet</p>
      </div>
    );
  }
  return (
    <SimpleTable
      isLoading={isLoading}
      rows={payments}
      rowKey={(p) => p.id}
      columns={[
        { header: "Date", cell: (p) => <span className="text-xs">{format(new Date(p.date), "MMM d, yyyy")}</span> },
        { header: "Reference", cell: (p) => <span className="font-mono text-xs">{p.reference}</span> },
        {
          header: "Purchase",
          cell: (p) =>
            p.purchase ? (
              <Link href={`/admin/dashboard/purchases/${p.purchase.id}`} className="font-mono text-xs hover:underline">
                {p.purchase.referenceNo}
              </Link>
            ) : (
              "—"
            ),
        },
        { header: "Account", cell: (p) => p.account.name },
        { header: "Method", cell: (p) => PAYMENT_METHODS[p.method] },
        { header: "Amount", align: "right", cell: (p) => <span className="font-semibold">{formatTaka(p.amount)}</span> },
      ]}
    />
  );
};

const LedgerTab = ({ supplierId }: { supplierId: string }) => {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [range, setRange] = useState<{ from?: string; to?: string }>({});

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["supplier", supplierId, "ledger", range.from, range.to],
    queryFn: () => getSupplierLedger(supplierId, range),
  });
  const ledger = data?.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-[150px]" />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-[150px]" />
        <Button size="sm" onClick={() => setRange({ from: from || undefined, to: to || undefined })}>
          Filter
        </Button>
        {(range.from || range.to) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setFrom("");
              setTo("");
              setRange({});
            }}
          >
            Clear
          </Button>
        )}
        {isFetching && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>

      {isLoading || !ledger ? (
        <div className="flex h-32 items-center justify-center">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-right">Debit (+)</TableHead>
                <TableHead className="text-right">Credit (−)</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(range.from || range.to) && (
                <TableRow className="bg-muted/40">
                  <TableCell colSpan={5} className="font-medium">
                    Brought forward
                  </TableCell>
                  <TableCell className="text-right font-semibold">{formatTaka(ledger.broughtForward)}</TableCell>
                </TableRow>
              )}
              {ledger.entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-20 text-center text-muted-foreground">
                    No entries in this period.
                  </TableCell>
                </TableRow>
              ) : (
                ledger.entries.map((entry, i) => (
                  <TableRow key={`${entry.type}-${entry.reference}-${i}`}>
                    <TableCell className="whitespace-nowrap text-xs">
                      {format(new Date(entry.date), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>{entry.description}</TableCell>
                    <TableCell className="font-mono text-xs">{entry.reference || "—"}</TableCell>
                    <TableCell className="text-right">
                      {Number(entry.debit) ? formatTaka(entry.debit) : ""}
                    </TableCell>
                    <TableCell className="text-right">
                      {Number(entry.credit) ? formatTaka(entry.credit) : ""}
                    </TableCell>
                    <TableCell className="text-right font-semibold">{formatTaka(entry.balance)}</TableCell>
                  </TableRow>
                ))
              )}
              <TableRow className="bg-muted/40">
                <TableCell colSpan={5} className="font-bold">
                  Closing balance (due)
                </TableCell>
                <TableCell className="text-right font-bold">{formatTaka(ledger.closingBalance)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default function SupplierProfile({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const [tab, setTab] = useState<Tab>("Ledger");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier", id],
    queryFn: () => getSupplierById(id),
    retry: false,
  });
  const supplier = data?.data;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["supplier", id] });
    void queryClient.invalidateQueries({ queryKey: ["suppliers"] });
  };

  const toggleActive = async () => {
    if (!supplier) return;
    if (supplier.isActive) {
      const ok = await confirmAction({
        title: `Deactivate "${supplier.companyName}"?`,
        text: "The supplier is hidden from lists and dropdowns. Past purchases keep their supplier.",
        confirmText: "Deactivate",
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      let result;
      if (supplier.isActive) {
        result = await deleteSupplier(supplier.id);
      } else {
        const formData = new FormData();
        formData.append("data", JSON.stringify({ isActive: true }));
        result = await updateSupplier(supplier.id, formData);
      }
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(supplier.isActive ? "Supplier deactivated" : "Supplier reactivated");
      refresh();
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !supplier) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed">
        <p className="text-muted-foreground">Supplier not found.</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/dashboard/suppliers">Back to suppliers</Link>
        </Button>
      </div>
    );
  }

  const { summary } = supplier;
  const cards = [
    { label: "Opening Balance", value: summary.openingBalance },
    { label: "Total Purchased", value: summary.totalPurchased },
    { label: "Paid", value: summary.totalPaid },
    { label: "Returned", value: summary.totalReturned },
    { label: "Due", value: summary.due, highlight: true },
  ];

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
        <Link href="/admin/dashboard/suppliers">
          <ArrowLeft className="size-4" /> Suppliers
        </Link>
      </Button>

      <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm md:flex-row md:items-start">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
          {supplier.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={supplier.image} alt={supplier.companyName} className="h-full w-full object-cover" />
          ) : (
            <Factory className="size-8 text-muted-foreground" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">{supplier.companyName}</h2>
            {supplier.isActive ? (
              <Badge variant="outline" className="border-green-200 bg-green-500/10 text-green-600">
                Active
              </Badge>
            ) : (
              <Badge variant="secondary">Inactive</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Contact: <span className="font-medium text-foreground">{supplier.name}</span>
            {supplier.vatNumber && <> · VAT: <span className="font-mono">{supplier.vatNumber}</span></>}
          </p>
          <div className="flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:gap-x-5">
            <span className="flex items-center gap-1.5">
              <Phone className="size-3.5 text-muted-foreground" /> {supplier.phone}
            </span>
            <span className="flex items-center gap-1.5">
              <Mail className="size-3.5 text-muted-foreground" /> {supplier.email}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5 text-muted-foreground" />
              {[supplier.address, supplier.city, supplier.state, supplier.postalCode, supplier.country]
                .filter(Boolean)
                .join(", ")}
            </span>
          </div>
          {supplier.note && <p className="whitespace-pre-line text-sm text-muted-foreground">{supplier.note}</p>}
        </div>

        <div className="flex shrink-0 gap-2">
          {can("supplier.update") && (
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setEditing(true)}>
              <Pencil className="size-4" /> Edit
            </Button>
          )}
          {can(supplier.isActive ? "supplier.delete" : "supplier.update") && (
            <Button
              variant={supplier.isActive ? "destructive" : "default"}
              size="sm"
              className="gap-1.5"
              disabled={busy}
              onClick={toggleActive}
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Power className="size-4" />}
              {supplier.isActive ? "Deactivate" : "Reactivate"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {cards.map((card) => (
          <div
            key={card.label}
            className={cn(
              "rounded-xl border bg-card p-4 shadow-sm",
              card.highlight && "border-primary/40 bg-primary/5",
            )}
          >
            <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
            <p className={cn("mt-1 text-lg font-bold", card.highlight && "text-primary")}>
              {formatTaka(card.value)}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-4 rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex gap-1 overflow-x-auto border-b">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setTab(name)}
              className={cn(
                "-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition-colors",
                tab === name
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {name}
            </button>
          ))}
        </div>

        {tab === "Ledger" && <LedgerTab supplierId={supplier.id} />}
        {tab === "Purchases" && <PurchaseTable supplierId={supplier.id} />}
        {tab === "Payments" && <PaymentsTab supplierId={supplier.id} />}
        {tab === "Returns" && <PurchaseReturnTable supplierId={supplier.id} />}
      </div>

      {editing && (
        <SupplierFormModal open onOpenChange={(open) => !open && setEditing(false)} supplier={supplier} />
      )}
    </div>
  );
}
