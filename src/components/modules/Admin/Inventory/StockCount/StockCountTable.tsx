"use client";

import { downloadTextFile } from "@/components/shared/CsvImportDialog";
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
import {
  deleteStockCount,
  finalizeStockCount,
  getStockCounts,
  getStockCountSheet,
} from "@/services/inventory.services";
import { IStockCount } from "@/types/inventory.types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Download, ListChecks, Loader2, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useWarehouseOptions } from "../WarehouseSelect";
import CreateStockCountModal from "./CreateStockCountModal";
import StockCountDifferencesDialog from "./StockCountDifferencesDialog";

const FILTER_DEFINITIONS = [serverManagedFilter.single("warehouseId")];

const stageOf = (c: IStockCount) =>
  c.isAdjusted
    ? { label: "Adjusted", className: "border-green-200 bg-green-500/10 text-green-600" }
    : c.finalizedAt
      ? { label: "Review differences", className: "border-amber-200 bg-amber-500/10 text-amber-600" }
      : { label: "Counting", className: "border-blue-200 bg-blue-500/10 text-blue-600" };

export default function StockCountTable({ initialQueryString }: { initialQueryString: string }) {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { data: warehouses = [] } = useWarehouseOptions();
  const [diffId, setDiffId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const uploadFor = useRef<string | null>(null);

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
    queryKey: ["stock-counts", queryString],
    queryFn: () => getStockCounts(Object.fromEntries(new URLSearchParams(queryString))),
  });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["stock-counts"] });

  const handleDownload = async (count: IStockCount) => {
    setBusyId(count.id);
    try {
      const result = await getStockCountSheet(count.id);
      if (!result.success || !result.data) return toast.error(result.message);
      downloadTextFile(result.data.filename, result.data.csv);
    } finally {
      setBusyId(null);
    }
  };

  const handleUpload = async (file: File) => {
    const id = uploadFor.current;
    if (!id) return;
    setBusyId(id);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await finalizeStockCount(id, formData);
      if (!result.success) return toast.error(result.message);
      toast.success(result.message);
      refresh();
      setDiffId(id);
    } finally {
      setBusyId(null);
      uploadFor.current = null;
    }
  };

  const handleDelete = async (count: IStockCount) => {
    const ok = await confirmAction({ title: `Delete stock count ${count.referenceNo}?`, confirmText: "Delete" });
    if (!ok) return;
    const result = await deleteStockCount(count.id);
    if (!result.success) return toast.error(result.message);
    toast.success(result.message);
    refresh();
  };

  const columns: ColumnDef<IStockCount>[] = [
    {
      accessorKey: "createdAt",
      header: "Date",
      cell: ({ row }) => <span className="whitespace-nowrap text-xs">{format(new Date(row.original.createdAt), "MMM d, yyyy")}</span>,
    },
    {
      accessorKey: "referenceNo",
      header: "Reference",
      cell: ({ row }) => <span className="font-mono text-xs font-bold">{row.original.referenceNo}</span>,
    },
    { id: "warehouse", header: "Warehouse", cell: ({ row }) => row.original.warehouse.name },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => (row.original.type === "FULL" ? "Full" : "Partial"),
    },
    {
      id: "stage",
      header: "Stage",
      cell: ({ row }) => {
        const stage = stageOf(row.original);
        return (
          <div className="flex flex-col gap-1">
            <Badge variant="outline" className={stage.className}>{stage.label}</Badge>
            {row.original.adjustments.map((a) => (
              <Link key={a.id} href={`/admin/dashboard/adjustments/${a.id}/edit`} className="font-mono text-xs hover:underline">
                {a.referenceNo}
              </Link>
            ))}
          </div>
        );
      },
    },
    {
      id: "steps",
      header: "Actions",
      cell: ({ row }) => {
        const count = row.original;
        const busy = busyId === count.id;
        return (
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant="outline" className="h-8 gap-1 text-xs" disabled={busy} onClick={() => handleDownload(count)}>
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />} Sheet
            </Button>
            {!count.isAdjusted && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 gap-1 text-xs"
                disabled={busy}
                onClick={() => {
                  uploadFor.current = count.id;
                  uploadRef.current?.click();
                }}
              >
                <Upload className="size-3.5" /> {count.finalizedAt ? "Re-upload" : "Upload counted"}
              </Button>
            )}
            {count.finalizedAt && (
              <Button size="sm" variant="secondary" className="h-8 gap-1 text-xs" onClick={() => setDiffId(count.id)}>
                <ListChecks className="size-3.5" /> Differences
              </Button>
            )}
            {count.adjustments.length === 0 && (
              <Button
                size="icon"
                variant="ghost"
                className="size-8 text-destructive"
                onClick={() => handleDelete(count)}
                aria-label="Delete stock count"
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <>
      <input
        ref={uploadRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void handleUpload(file);
        }}
      />

      <DataTable
        columns={columns}
        data={response?.data ?? []}
        isLoading={isLoading || isFetching || isRouteRefreshPending}
        emptyMessage="No stock counts yet."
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
        toolbarAction={<CreateStockCountModal />}
      />

      <StockCountDifferencesDialog stockCountId={diffId} onOpenChange={(open) => !open && setDiffId(null)} />
    </>
  );
}
