"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/lib/confirmAction";
import { deletePurchaseReturn, getPurchaseReturns } from "@/services/erp.services";
import { IPurchaseReturn } from "@/types/erp.types";
import { useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { fmtDate, formatTaka } from "../Erp/erpUtils";
import { DateRangeBar } from "../Erp/ReportParts";
import { useErpList } from "../Erp/useErpList";
import WarehouseSelect from "../Inventory/WarehouseSelect";
import { FilterSelect } from "./PurchaseTable";

export default function PurchaseReturnTable({ supplierId }: { supplierId?: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [range, setRange] = useState({ from: "", to: "" });
  const [warehouseId, setWarehouseId] = useState("");
  const [refundMode, setRefundMode] = useState("");
  const { tableProps } = useErpList("purchase-returns", getPurchaseReturns, { ...range, warehouseId, refundMode, supplierId }, {
    searchPlaceholder: "Search reference, supplier or note...",
  });

  const remove = async (r: IPurchaseReturn) => {
    const ok = await confirmAction({
      title: `Delete return ${r.referenceNo}?`,
      text: "The goods go back into stock and a cash refund is taken back out of its account.",
      confirmText: "Delete",
    });
    if (!ok) return;
    const result = await deletePurchaseReturn(r.id);
    if (!result.success) return toast.error(result.message);
    toast.success("Return deleted");
    void queryClient.invalidateQueries({ queryKey: ["purchase-returns"] });
    void queryClient.invalidateQueries({ queryKey: ["accounts"] });
  };

  const columns: ColumnDef<IPurchaseReturn>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="whitespace-nowrap text-xs">{fmtDate(row.original.date)}</span> },
    {
      accessorKey: "referenceNo",
      header: "Reference",
      cell: ({ row }) => (
        <Link href={`/admin/dashboard/purchase-returns/${row.original.id}`} className="font-mono text-xs font-bold hover:underline">
          {row.original.referenceNo}
        </Link>
      ),
    },
    { id: "purchase", header: "Purchase", cell: ({ row }) => <span className="font-mono text-xs">{row.original.purchase?.referenceNo ?? "—"}</span> },
    { id: "supplier", header: "Supplier", cell: ({ row }) => row.original.supplier?.companyName ?? "—" },
    { id: "warehouse", header: "Warehouse", cell: ({ row }) => <span className="text-xs">{row.original.warehouse.name}</span> },
    {
      accessorKey: "refundMode",
      header: "Refund",
      cell: ({ row }) =>
        row.original.refundMode === "CASH" ? (
          <Badge variant="outline">Cash · {row.original.account?.name ?? "—"}</Badge>
        ) : (
          <Badge variant="outline" className="border-blue-200 bg-blue-500/10 text-blue-600">
            Against due
          </Badge>
        ),
    },
    { accessorKey: "grandTotal", header: "Grand total", cell: ({ row }) => <span className="font-semibold">{formatTaka(row.original.grandTotal)}</span> },
  ];

  return (
    <div className="space-y-3">
      <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })}>
        <div className="w-44">
          <WarehouseSelect value={warehouseId} onChange={setWarehouseId} allowAll className="h-9" />
        </div>
        <FilterSelect
          value={refundMode}
          onChange={setRefundMode}
          all="Any refund"
          options={[
            { value: "CASH", label: "Cash refund" },
            { value: "ADJUST_DUE", label: "Against due" },
          ]}
        />
      </DateRangeBar>
      <DataTable
        columns={columns}
        {...tableProps}
        emptyMessage="No purchase returns yet."
        actions={{
          onView: (r) => router.push(`/admin/dashboard/purchase-returns/${r.id}`),
          onEdit: (r) => router.push(`/admin/dashboard/purchase-returns/${r.id}/edit`),
          onDelete: remove,
        }}
        toolbarAction={
          <Button asChild size="sm" className="gap-1.5 shadow-md">
            <Link href="/admin/dashboard/purchase-returns/add">
              <Plus className="size-4" /> New Return
            </Link>
          </Button>
        }
      />
    </div>
  );
}
