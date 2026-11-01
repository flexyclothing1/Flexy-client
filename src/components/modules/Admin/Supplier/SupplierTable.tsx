"use client";

import DataTable from "@/components/shared/table/DataTable";
import { DataTableFilterConfig } from "@/components/shared/table/DataTableFilters";
import { Button } from "@/components/ui/button";
import { useServerManagedDataTable } from "@/hooks/useServerManagedDataTable";
import {
  serverManagedFilter,
  useServerManagedDataTableFilters,
} from "@/hooks/useServerManagedDataTableFilters";
import { useServerManagedDataTableSearch } from "@/hooks/useServerManagedDatatableSearch";
import { confirmAction } from "@/lib/confirmAction";
import { usePermissions } from "@/providers/PermissionProvider";
import { deleteSupplier, exportSuppliers, getSuppliers } from "@/services/supplier.services";
import { PaginationMeta } from "@/types/api.types";
import { ISupplier } from "@/types/supplier.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RowSelectionState } from "@tanstack/react-table";
import { Download, Loader2, Plus, Printer } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import ImportSuppliersDialog from "./ImportSuppliersDialog";
import SupplierBulkActions from "./SupplierBulkActions";
import SupplierFormModal from "./SupplierFormModal";
import { supplierColumns, supplierSelectColumn } from "./supplierColumns";
import { exportSuppliersCsv, printSuppliers } from "./supplierExport";

const FILTER_DEFINITIONS = [serverManagedFilter.single("isActive")];

// No value = active only (the server default)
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

const SupplierTable = ({ initialQueryString }: { initialQueryString: string }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { can } = usePermissions();

  // undefined = closed, null = add, supplier = edit
  const [formSupplier, setFormSupplier] = useState<ISupplier | null | undefined>(undefined);
  const [exporting, setExporting] = useState<"csv" | "print" | null>(null);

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
    queryKey: ["suppliers", queryString],
    queryFn: () => getSuppliers(Object.fromEntries(new URLSearchParams(queryString))),
  });

  const suppliers: ISupplier[] = response?.data ?? [];
  const meta: PaginationMeta | undefined = response?.meta;

  // Selection is tied to the query, so a new page / search starts empty
  const [selection, setSelection] = useState<{ query: string; rows: RowSelectionState }>({
    query: "",
    rows: {},
  });
  const selectedRows = selection.query === queryString ? selection.rows : {};
  const selectedIds = suppliers.filter((s) => selectedRows[s.id]).map((s) => s.id);
  const canDelete = can("supplier.delete");

  const handleDelete = async (supplier: ISupplier) => {
    const ok = await confirmAction({
      title: `Deactivate "${supplier.companyName}"?`,
      text: "The supplier is hidden from lists and dropdowns. Past purchases keep their supplier.",
      confirmText: "Deactivate",
    });
    if (!ok) return;
    const result = await deleteSupplier(supplier.id);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success(result.message);
    void queryClient.invalidateQueries({ queryKey: ["suppliers"] });
  };

  // Export everything matching the current search / status, not just this page
  const handleExport = async (kind: "csv" | "print") => {
    setExporting(kind);
    try {
      const params = Object.fromEntries(new URLSearchParams(queryString));
      const result = await exportSuppliers({
        ...(params.searchTerm && { searchTerm: params.searchTerm }),
        ...(params.isActive && { isActive: params.isActive }),
      });
      if (!result.success || !result.data) {
        toast.error(result.message || "Export failed");
        return;
      }
      if (result.data.length === 0) {
        toast.info("No suppliers to export");
        return;
      }
      if (kind === "csv") exportSuppliersCsv(result.data);
      else if (!printSuppliers(result.data)) toast.error("Allow pop-ups to print");
    } finally {
      setExporting(null);
    }
  };

  return (
    <>
      {canDelete && (
        <SupplierBulkActions
          selectedIds={selectedIds}
          onClear={() => setSelection({ query: queryString, rows: {} })}
        />
      )}

      <DataTable
        columns={canDelete ? [supplierSelectColumn, ...supplierColumns] : supplierColumns}
        data={suppliers}
        isLoading={isLoading || isFetching || isRouteRefreshPending}
        emptyMessage="No suppliers found."
        sorting={{ state: optimisticSortingState, onSortingChange: handleSortingChange }}
        pagination={{ state: optimisticPaginationState, onPaginationChange: handlePaginationChange }}
        search={{
          initialValue: searchTermFromUrl,
          placeholder: "Search by company, name, email, phone...",
          debounceMs: 500,
          onDebouncedChange: handleDebouncedSearchChange,
        }}
        filters={{
          configs: FILTER_CONFIGS,
          values: filterValues,
          onFilterChange: handleFilterChange,
          onClearAll: clearAllFilters,
        }}
        meta={meta}
        actions={{
          onView: (s) => router.push(`/admin/dashboard/suppliers/${s.id}`),
          ...(can("supplier.update") && { onEdit: (s: ISupplier) => setFormSupplier(s) }),
          ...(canDelete && { onDelete: handleDelete }),
        }}
        rowSelection={
          canDelete
            ? {
                state: selectedRows,
                onRowSelectionChange: (rows) => setSelection({ query: queryString, rows }),
                getRowId: (s) => s.id,
              }
            : undefined
        }
        toolbarAction={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-2"
              disabled={exporting !== null}
              onClick={() => handleExport("csv")}
            >
              {exporting === "csv" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              CSV
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-2"
              disabled={exporting !== null}
              onClick={() => handleExport("print")}
            >
              {exporting === "print" ? <Loader2 className="size-4 animate-spin" /> : <Printer className="size-4" />}
              Print
            </Button>
            {can("supplier.create") && (
              <>
                <ImportSuppliersDialog />
                <Button type="button" size="sm" className="gap-1.5 shadow-md" onClick={() => setFormSupplier(null)}>
                  <Plus className="size-4" />
                  Add Supplier
                </Button>
              </>
            )}
          </div>
        }
      />

      {formSupplier !== undefined && (
        <SupplierFormModal
          open
          onOpenChange={(open) => !open && setFormSupplier(undefined)}
          supplier={formSupplier}
        />
      )}
    </>
  );
};

export default SupplierTable;
