"use client";

import DataTable from "@/components/shared/table/DataTable";
import { DataTableFilterConfig } from "@/components/shared/table/DataTableFilters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useServerManagedDataTable } from "@/hooks/useServerManagedDataTable";
import {
  serverManagedFilter,
  useServerManagedDataTableFilters,
} from "@/hooks/useServerManagedDataTableFilters";
import { useServerManagedDataTableSearch } from "@/hooks/useServerManagedDatatableSearch";
import { confirmAction } from "@/lib/confirmAction";
import { deleteTransfer, getTransfers } from "@/services/inventory.services";
import { ITransfer } from "@/types/inventory.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useWarehouseOptions } from "../WarehouseSelect";
import { formatQty, formatTaka, TRANSFER_STATUS } from "../inventoryUtils";
import TransferViewDialog from "./TransferViewDialog";

const FILTER_DEFINITIONS = [
  serverManagedFilter.single("status"),
  serverManagedFilter.single("warehouseId"),
];

export default function TransferTable({ initialQueryString }: { initialQueryString: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [viewingId, setViewingId] = useState<string | null>(null);
  const { data: warehouses = [] } = useWarehouseOptions();

  const {
    queryStringFromUrl,
    optimisticSortingState,
    optimisticPaginationState,
    isRouteRefreshPending,
    updateParams,
    handleSortingChange,
    handlePaginationChange,
  } = useServerManagedDataTable({ searchParams, refreshServer: false });
  const queryString = queryStringFromUrl || initialQueryString;

  const { searchTermFromUrl, handleDebouncedSearchChange } = useServerManagedDataTableSearch({
    searchParams,
    updateParams,
  });
  const { filterValues, handleFilterChange, clearAllFilters } = useServerManagedDataTableFilters({
    searchParams,
    definitions: FILTER_DEFINITIONS,
    updateParams,
  });

  const filterConfigs: DataTableFilterConfig[] = useMemo(
    () => [
      {
        id: "status",
        label: "Status",
        type: "single-select",
        options: Object.entries(TRANSFER_STATUS).map(([value, s]) => ({ value, label: s.label })),
      },
      {
        id: "warehouseId",
        label: "Warehouse",
        type: "single-select",
        options: warehouses.map((w) => ({ value: w.id, label: w.name })),
      },
    ],
    [warehouses],
  );

  const params = Object.fromEntries(new URLSearchParams(queryString));
  const [from, setFrom] = useState(params.from ?? "");
  const [to, setTo] = useState(params.to ?? "");
  const applyRange = (nextFrom: string, nextTo: string) =>
    updateParams(
      (p) => {
        if (nextFrom) p.set("from", nextFrom);
        else p.delete("from");
        if (nextTo) p.set("to", nextTo);
        else p.delete("to");
      },
      { resetPage: true },
    );

  const { data: response, isLoading, isFetching } = useQuery({
    queryKey: ["transfers", queryString],
    queryFn: () => getTransfers(Object.fromEntries(new URLSearchParams(queryString))),
  });

  const handleDelete = async (t: ITransfer) => {
    const ok = await confirmAction({
      title: `Delete transfer ${t.referenceNo}?`,
      text: "Every stock movement of this transfer is undone. This fails if the moved stock was already sold.",
      confirmText: "Delete",
    });
    if (!ok) return;
    const result = await deleteTransfer(t.id);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    void queryClient.invalidateQueries({ queryKey: ["transfers"] });
    void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
  };

  const columns: ColumnDef<ITransfer>[] = [
    {
      accessorKey: "date",
      header: "Date",
      cell: ({ row }) => <span className="whitespace-nowrap text-xs">{format(new Date(row.original.date), "MMM d, yyyy")}</span>,
    },
    {
      accessorKey: "referenceNo",
      header: "Reference",
      cell: ({ row }) => (
        <button type="button" className="font-mono text-xs font-bold hover:underline" onClick={() => setViewingId(row.original.id)}>
          {row.original.referenceNo}
        </button>
      ),
    },
    {
      id: "route",
      header: "From → To",
      cell: ({ row }) => (
        <span className="flex items-center gap-1.5 text-sm">
          {row.original.fromWarehouse.name}
          <ArrowRight className="size-3.5 text-muted-foreground" />
          {row.original.toWarehouse.name}
        </span>
      ),
    },
    {
      accessorKey: "totalQty",
      header: "Pieces",
      cell: ({ row }) => `${formatQty(row.original.totalQty)} (${row.original.itemCount} items)`,
    },
    {
      accessorKey: "grandTotal",
      header: "Grand total",
      cell: ({ row }) => <span className="font-semibold">{formatTaka(row.original.grandTotal)}</span>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant="outline" className={TRANSFER_STATUS[row.original.status].className}>
          {TRANSFER_STATUS[row.original.status].label}
        </Badge>
      ),
    },
  ];

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-[150px]" />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-[150px]" />
        <Button size="sm" onClick={() => applyRange(from, to)}>
          Filter dates
        </Button>
        {(params.from || params.to) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setFrom("");
              setTo("");
              applyRange("", "");
            }}
          >
            Clear
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={response?.data ?? []}
        isLoading={isLoading || isFetching || isRouteRefreshPending}
        emptyMessage="No transfers yet."
        sorting={{ state: optimisticSortingState, onSortingChange: handleSortingChange }}
        pagination={{ state: optimisticPaginationState, onPaginationChange: handlePaginationChange }}
        search={{
          initialValue: searchTermFromUrl,
          placeholder: "Search reference or note...",
          debounceMs: 500,
          onDebouncedChange: handleDebouncedSearchChange,
        }}
        filters={{
          configs: filterConfigs,
          values: filterValues,
          onFilterChange: handleFilterChange,
          onClearAll: clearAllFilters,
        }}
        meta={response?.meta}
        actions={{
          onView: (t) => setViewingId(t.id),
          onEdit: (t) => router.push(`/admin/dashboard/transfers/${t.id}/edit`),
          onDelete: handleDelete,
        }}
        toolbarAction={
          <Button asChild size="sm" className="gap-1.5 shadow-md">
            <Link href="/admin/dashboard/transfers/add">
              <Plus className="size-4" /> New Transfer
            </Link>
          </Button>
        }
      />

      <TransferViewDialog transferId={viewingId} onOpenChange={(open) => !open && setViewingId(null)} />
    </>
  );
}
