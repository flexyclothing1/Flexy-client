"use client";

import CsvImportDialog from "@/components/shared/CsvImportDialog";
import DataTable from "@/components/shared/table/DataTable";
import { DataTableFilterConfig } from "@/components/shared/table/DataTableFilters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useServerManagedDataTable } from "@/hooks/useServerManagedDataTable";
import {
  serverManagedFilter,
  useServerManagedDataTableFilters,
} from "@/hooks/useServerManagedDataTableFilters";
import { useServerManagedDataTableSearch } from "@/hooks/useServerManagedDatatableSearch";
import { confirmAction } from "@/lib/confirmAction";
import { usePermissions } from "@/providers/PermissionProvider";
import {
  bulkDeleteWarehouses,
  deleteWarehouse,
  getStockSummary,
  getWarehouses,
  importWarehouses,
} from "@/services/inventory.services";
import { IWarehouse } from "@/types/inventory.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, RowSelectionState } from "@tanstack/react-table";
import { Plus, Star, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import StockSummaryCards from "../StockSummaryCards";
import { formatQty } from "../inventoryUtils";
import WarehouseFormModal from "./WarehouseFormModal";

const FILTER_DEFINITIONS = [serverManagedFilter.single("isActive")];
const FILTER_CONFIGS: DataTableFilterConfig[] = [
  {
    id: "isActive",
    label: "Status",
    type: "single-select",
    options: [
      { label: "Active", value: "true" },
      { label: "Inactive", value: "false" },
      { label: "All", value: "all" },
    ],
  },
];

const selectColumn: ColumnDef<IWarehouse> = {
  id: "select",
  header: ({ table }) => (
    <Checkbox
      checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
      onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
      aria-label="Select all"
      className="translate-y-[2px]"
    />
  ),
  cell: ({ row }) => (
    <Checkbox
      checked={row.getIsSelected()}
      onCheckedChange={(v) => row.toggleSelected(!!v)}
      aria-label="Select row"
      className="translate-y-[2px]"
    />
  ),
  enableSorting: false,
};

const columns: ColumnDef<IWarehouse>[] = [
  {
    accessorKey: "name",
    header: "Warehouse",
    cell: ({ row }) => (
      <Link href={`/admin/dashboard/warehouses/${row.original.id}`} className="flex flex-col hover:underline">
        <span className="flex items-center gap-1.5 font-semibold">
          {row.original.name}
          {row.original.isDefault && (
            <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/10 text-primary">
              <Star className="size-3" /> Default
            </Badge>
          )}
        </span>
        <span className="max-w-[260px] truncate text-xs text-muted-foreground">{row.original.address}</span>
      </Link>
    ),
  },
  {
    accessorKey: "phone",
    header: "Contact",
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex flex-col text-sm">
        <span>{row.original.phone || "—"}</span>
        <span className="text-xs text-muted-foreground">{row.original.email}</span>
      </div>
    ),
  },
  {
    id: "items",
    header: "Items",
    cell: ({ row }) => formatQty(row.original.itemCount ?? 0),
  },
  {
    id: "pieces",
    header: "Pieces",
    cell: ({ row }) => <span className="font-semibold">{formatQty(row.original.totalQty ?? 0)}</span>,
  },
  {
    accessorKey: "isActive",
    header: "Status",
    cell: ({ row }) =>
      row.original.isActive ? (
        <Badge variant="outline" className="border-green-200 bg-green-500/10 text-green-600">Active</Badge>
      ) : (
        <Badge variant="secondary">Inactive</Badge>
      ),
  },
];

const DEACTIVATE_NOTE = "Only a warehouse that is not the default and holds no stock can be deactivated.";

export default function WarehouseTable({ initialQueryString }: { initialQueryString: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const canManage = can("warehouse.manage");

  // undefined = closed, null = add, warehouse = edit
  const [formWarehouse, setFormWarehouse] = useState<IWarehouse | null | undefined>(undefined);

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

  const { data: response, isLoading, isFetching } = useQuery({
    queryKey: ["warehouses", queryString],
    queryFn: () => getWarehouses(Object.fromEntries(new URLSearchParams(queryString))),
  });
  const warehouses = response?.data ?? [];

  const { data: summary } = useQuery({
    queryKey: ["warehouses", "summary"],
    queryFn: async () => (await getStockSummary()).data,
  });

  const [selection, setSelection] = useState<{ query: string; rows: RowSelectionState }>({ query: "", rows: {} });
  const selectedRows = selection.query === queryString ? selection.rows : {};
  const selectedIds = warehouses.filter((w) => selectedRows[w.id]).map((w) => w.id);
  const clearSelection = () => setSelection({ query: queryString, rows: {} });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["warehouses"] });
  };

  const handleDelete = async (warehouse: IWarehouse) => {
    const ok = await confirmAction({
      title: `Deactivate "${warehouse.name}"?`,
      text: DEACTIVATE_NOTE,
      confirmText: "Deactivate",
    });
    if (!ok) return;
    const result = await deleteWarehouse(warehouse.id);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    refresh();
  };

  const handleBulkDelete = async () => {
    const ok = await confirmAction({
      title: `Deactivate ${selectedIds.length} warehouse(s)?`,
      text: DEACTIVATE_NOTE,
      confirmText: "Deactivate",
    });
    if (!ok) return;
    const result = await bulkDeleteWarehouses(selectedIds);
    if (!result.success || !result.data) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    result.data.skipped.forEach((s) => toast.warning(s.reason));
    clearSelection();
    refresh();
  };

  return (
    <div className="space-y-4">
      <StockSummaryCards summary={summary} />

      {canManage && selectedIds.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 sm:flex-row sm:items-center">
          <span className="font-semibold">{selectedIds.length} selected</span>
          <div className="flex gap-2 sm:ml-auto">
            <Button size="sm" variant="destructive" className="h-9 gap-1.5" onClick={handleBulkDelete}>
              <Trash2 className="size-4" /> Deactivate
            </Button>
            <Button size="sm" variant="ghost" className="h-9 gap-1.5" onClick={clearSelection}>
              <X className="size-4" /> Clear
            </Button>
          </div>
        </div>
      )}

      <DataTable
        columns={canManage ? [selectColumn, ...columns] : columns}
        data={warehouses}
        isLoading={isLoading || isFetching || isRouteRefreshPending}
        emptyMessage="No warehouses found."
        sorting={{ state: optimisticSortingState, onSortingChange: handleSortingChange }}
        pagination={{ state: optimisticPaginationState, onPaginationChange: handlePaginationChange }}
        search={{
          initialValue: searchTermFromUrl,
          placeholder: "Search warehouses...",
          debounceMs: 500,
          onDebouncedChange: handleDebouncedSearchChange,
        }}
        filters={{
          configs: FILTER_CONFIGS,
          values: filterValues,
          onFilterChange: handleFilterChange,
          onClearAll: clearAllFilters,
        }}
        meta={response?.meta}
        actions={{
          onView: (w) => router.push(`/admin/dashboard/warehouses/${w.id}`),
          ...(canManage && { onEdit: (w: IWarehouse) => setFormWarehouse(w), onDelete: handleDelete }),
        }}
        rowSelection={
          canManage
            ? {
                state: selectedRows,
                onRowSelectionChange: (rows) => setSelection({ query: queryString, rows }),
                getRowId: (w) => w.id,
              }
            : undefined
        }
        toolbarAction={
          canManage && (
            <div className="flex flex-wrap items-center gap-2">
              <CsvImportDialog
                title="Import Warehouses"
                description="Rows are matched by name: existing warehouses are updated and re-activated, new ones are created."
                sampleHeader="name,phone,email,address"
                sampleRow='Dhanmondi Store,01711000001,dhanmondi@example.com,"House 12, Road 5, Dhanmondi"'
                sampleFilename="warehouse-import-sample.csv"
                requiredNote="Required: name, address."
                onImport={importWarehouses}
                onImported={refresh}
              />
              <Button type="button" size="sm" className="gap-1.5 shadow-md" onClick={() => setFormWarehouse(null)}>
                <Plus className="size-4" /> Add Warehouse
              </Button>
            </div>
          )
        }
      />

      {formWarehouse !== undefined && (
        <WarehouseFormModal
          open
          onOpenChange={(open) => !open && setFormWarehouse(undefined)}
          warehouse={formWarehouse}
        />
      )}
    </div>
  );
}
