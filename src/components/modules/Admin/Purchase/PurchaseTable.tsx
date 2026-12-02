"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { confirmAction } from "@/lib/confirmAction";
import { usePermissions } from "@/providers/PermissionProvider";
import { deletePurchase, getPurchases } from "@/services/erp.services";
import { IPurchase, PurchasePaymentStatus, PurchaseStatus } from "@/types/erp.types";
import { useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { SupplierSelect } from "../Erp/ErpSelects";
import { fmtDate, formatTaka, n, PAYMENT_STATUS, PURCHASE_STATUS } from "../Erp/erpUtils";
import { DateRangeBar } from "../Erp/ReportParts";
import { useErpList } from "../Erp/useErpList";
import WarehouseSelect from "../Inventory/WarehouseSelect";
import { PaymentDialog, PaymentsListDialog } from "./PurchasePayments";

const ALL = "__all__";

export default function PurchaseTable({ supplierId: fixedSupplierId }: { supplierId?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const [range, setRange] = useState({ from: "", to: "" });
  const [warehouseId, setWarehouseId] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [supplier, setSupplier] = useState<{ id: string; label: string | null }>({ id: "", label: null });
  const [paying, setPaying] = useState<IPurchase | null>(null);
  const [viewingPayments, setViewingPayments] = useState<IPurchase | null>(null);

  const { tableProps } = useErpList(
    "purchases",
    getPurchases,
    { ...range, warehouseId, status, paymentStatus, supplierId: fixedSupplierId ?? supplier.id },
    { searchPlaceholder: "Search reference, supplier or note..." },
  );

  const remove = async (p: IPurchase) => {
    const ok = await confirmAction({
      title: `Delete purchase ${p.referenceNo}?`,
      text: "Its stock is taken back out of the warehouse and every payment is undone. This fails if the stock was already sold.",
      confirmText: "Delete",
    });
    if (!ok) return;
    const result = await deletePurchase(p.id);
    if (!result.success) return toast.error(result.message);
    toast.success("Purchase deleted");
    void queryClient.invalidateQueries({ queryKey: ["purchases"] });
    void queryClient.invalidateQueries({ queryKey: ["accounts"] });
  };

  const columns: ColumnDef<IPurchase>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="whitespace-nowrap text-xs">{fmtDate(row.original.date)}</span> },
    {
      accessorKey: "referenceNo",
      header: "Reference",
      cell: ({ row }) => (
        <Link href={`/admin/dashboard/purchases/${row.original.id}`} className="font-mono text-xs font-bold hover:underline">
          {row.original.referenceNo}
        </Link>
      ),
    },
    { id: "supplier", header: "Supplier", cell: ({ row }) => row.original.supplier?.companyName ?? <span className="text-muted-foreground">—</span> },
    { id: "warehouse", header: "Warehouse", cell: ({ row }) => <span className="text-xs">{row.original.warehouse.name}</span> },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant="outline" className={PURCHASE_STATUS[row.original.status].className}>
          {PURCHASE_STATUS[row.original.status].label}
        </Badge>
      ),
    },
    { accessorKey: "grandTotal", header: "Grand total", cell: ({ row }) => <span className="font-semibold">{formatTaka(row.original.grandTotal)}</span> },
    { accessorKey: "paidAmount", header: "Paid", cell: ({ row }) => formatTaka(row.original.paidAmount) },
    {
      id: "due",
      header: "Due",
      cell: ({ row }) => {
        const due = n(row.original.grandTotal) - n(row.original.paidAmount);
        return <span className={due > 0 ? "font-semibold text-red-600" : ""}>{formatTaka(due)}</span>;
      },
    },
    {
      accessorKey: "paymentStatus",
      header: "Payment",
      cell: ({ row }) => (
        <Badge variant="outline" className={PAYMENT_STATUS[row.original.paymentStatus].className}>
          {PAYMENT_STATUS[row.original.paymentStatus].label}
        </Badge>
      ),
    },
  ];

  const canPay = can("purchase.payment");

  return (
    <div className="space-y-3">
      <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })}>
        <div className="w-44">
          <WarehouseSelect value={warehouseId} onChange={setWarehouseId} allowAll className="h-9" />
        </div>
        <FilterSelect
          value={status}
          onChange={setStatus}
          all="All statuses"
          options={(Object.keys(PURCHASE_STATUS) as PurchaseStatus[]).map((s) => ({ value: s, label: PURCHASE_STATUS[s].label }))}
        />
        <FilterSelect
          value={paymentStatus}
          onChange={setPaymentStatus}
          all="Any payment"
          options={(Object.keys(PAYMENT_STATUS) as PurchasePaymentStatus[]).map((s) => ({ value: s, label: PAYMENT_STATUS[s].label }))}
        />
        {!fixedSupplierId && (
          <div className="w-56">
            <SupplierSelect value={supplier.id} label={supplier.label} onChange={(id, label) => setSupplier({ id, label })} placeholder="Any supplier" />
          </div>
        )}
      </DateRangeBar>

      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No purchases yet."
        actions={{
          onView: (p) => router.push(`/admin/dashboard/purchases/${p.id}`),
          ...(can("purchase.update") && { onEdit: (p: IPurchase) => router.push(`/admin/dashboard/purchases/${p.id}/edit`) }),
          extra: canPay
            ? [
                { label: "Add payment", hidden: (p) => p.paymentStatus === "PAID", onClick: (p) => setPaying(p) },
                { label: "View payments", onClick: (p) => setViewingPayments(p) },
              ]
            : [],
          ...(can("purchase.delete") && { onDelete: remove }),
        }}
        toolbarAction={
          can("purchase.create") && (
            <Button asChild size="sm" className="gap-1.5 shadow-md">
              <Link href="/admin/dashboard/purchases/add">
                <Plus className="size-4" /> New Purchase
              </Link>
            </Button>
          )
        }
      />

      {paying && <PaymentDialog purchase={paying} payment={null} onClose={() => setPaying(null)} />}
      {viewingPayments && <PaymentsListDialog purchase={viewingPayments} onClose={() => setViewingPayments(null)} />}
    </div>
  );
}

export function FilterSelect({
  value,
  onChange,
  all,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  all: string;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
      <SelectTrigger className="h-9 w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{all}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
