"use client";

import DataTable from "@/components/shared/table/DataTable";
import { DataTableFilterConfig } from "@/components/shared/table/DataTableFilters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useServerManagedDataTable } from "@/hooks/useServerManagedDataTable";
import {
  serverManagedFilter,
  useServerManagedDataTableFilters,
} from "@/hooks/useServerManagedDataTableFilters";
import { useServerManagedDataTableSearch } from "@/hooks/useServerManagedDatatableSearch";
import { confirmAction } from "@/lib/confirmAction";
import { deleteAdjustment, getAdjustments } from "@/services/inventory.services";
import { IAdjustment } from "@/types/inventory.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { toast } from "sonner";
import { useWarehouseOptions } from "../WarehouseSelect";
import { formatQty } from "../inventoryUtils";

const FILTER_DEFINITIONS = [serverManagedFilter.single("warehouseId")];

const columns: ColumnDef<IAdjustment>[] = [
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => <span className="whitespace-nowrap text-xs">{format(new Date(row.original.date), "MMM d, yyyy")}</span>,
  },
  {
    accessorKey: "referenceNo",
    header: "Reference",
    cell: ({ row }) => (
      <Link href={`/admin/dashboard/adjustments/${row.original.id}/edit`} className="font-mono text-xs font-bold hover:underline">
        {row.original.referenceNo}
      </Link>
    ),
  },
  {
    id: "warehouse",
    header: "Warehouse",
    cell: ({ row }) => row.original.warehouse.name,
  },
  {
    accessorKey: "itemCount",
    header: "Lines",
    cell: ({ row }) => `${row.original.itemCount} items · ${formatQty(row.original.totalQty)} pcs`,
  },
  {
    id: "source",
    header: "From",
    cell: ({ row }) =>
      row.original.stockCount ? (
        <Badge variant="outline" className="font-mono">{row.original.stockCount.referenceNo}</Badge>
      ) : (
        <span className="text-xs text-muted-foreground">Manual</span>
      ),
  },
  {
    accessorKey: "note",
    header: "Note",
    enableSorting: false,
    cell: ({ row }) => <span className="block max-w-[220px] truncate text-xs text-muted-foreground">{row.original.note || "—"}</span>,
  },
];

export default function AdjustmentTable({ initialQueryString }: { initialQueryString: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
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
        id: "warehouseId",
        label: "Warehouse",
        type: "single-select",
        options: warehouses.map((w) => ({ value: w.id, label: w.name })),
      },
    ],
    [warehouses],
  );

  const { data: response, isLoading, isFetching } = useQuery({
    queryKey: ["adjustments", queryString],
    queryFn: () => getAdjustments(Object.fromEntries(new URLSearchParams(queryString))),
  });

  const handleDelete = async (a: IAdjustment) => {
    const ok = await confirmAction({
      title: `Delete adjustment ${a.referenceNo}?`,
      text: "Its stock changes are undone. This fails if stock it added was already used.",
      confirmText: "Delete",
    });
    if (!ok) return;
    const result = await deleteAdjustment(a.id);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    void queryClient.invalidateQueries({ queryKey: ["adjustments"] });
    void queryClient.invalidateQueries({ queryKey: ["stock-counts"] });
    void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
  };

  return (
    <DataTable
      columns={columns}
      data={response?.data ?? []}
      isLoading={isLoading || isFetching || isRouteRefreshPending}
      emptyMessage="No adjustments yet."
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
        onEdit: (a) => router.push(`/admin/dashboard/adjustments/${a.id}/edit`),
        onDelete: handleDelete,
      }}
      toolbarAction={
        <Button asChild size="sm" className="gap-1.5 shadow-md">
          <Link href="/admin/dashboard/adjustments/add">
            <Plus className="size-4" /> New Adjustment
          </Link>
        </Button>
      }
    />
  );
}
