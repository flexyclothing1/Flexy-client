"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/providers/PermissionProvider";
import { getWarehouseById, getWarehouseStock } from "@/services/inventory.services";
import { IWarehouseStockRow } from "@/types/inventory.types";
import { useQuery } from "@tanstack/react-query";
import { ColumnDef, PaginationState } from "@tanstack/react-table";
import { ArrowLeft, History, Loader2, Mail, MapPin, Package, Pencil, Phone, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import StockSummaryCards from "../StockSummaryCards";
import { formatQty, formatTaka } from "../inventoryUtils";
import WarehouseFormModal from "./WarehouseFormModal";

const columns: ColumnDef<IWarehouseStockRow>[] = [
  {
    accessorKey: "name",
    header: "Product",
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
          {row.original.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.original.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <Package className="size-4 text-muted-foreground" />
          )}
        </div>
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-semibold">{row.original.name}</span>
          <span className="text-xs text-muted-foreground">
            {row.original.combination ?? "—"} · <span className="font-mono">{row.original.code || "No SKU"}</span>
          </span>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "qty",
    header: "Qty",
    cell: ({ row }) => (
      <span className={cn("font-bold", row.original.isLow && "text-red-600")}>
        {formatQty(row.original.qty)}
        {row.original.isLow && (
          <Badge variant="outline" className="ml-2 border-red-200 bg-red-500/10 text-red-600">
            Low
          </Badge>
        )}
      </span>
    ),
  },
  {
    id: "costValue",
    header: "Value at cost",
    cell: ({ row }) => (
      <div className="flex flex-col text-sm">
        <span className="font-semibold">{formatTaka(row.original.costValue)}</span>
        <span className="text-xs text-muted-foreground">{formatTaka(row.original.cost)} each</span>
      </div>
    ),
  },
  {
    id: "priceValue",
    header: "Value at sell price",
    cell: ({ row }) => (
      <div className="flex flex-col text-sm">
        <span className="font-semibold">{formatTaka(row.original.priceValue)}</span>
        <span className="text-xs text-muted-foreground">{formatTaka(row.original.price)} each</span>
      </div>
    ),
  },
  {
    id: "history",
    header: "",
    cell: ({ row }) => (
      <Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-xs">
        <Link
          href={`/admin/dashboard/stock-movements?productId=${row.original.productId}${
            row.original.variantId ? `&variantId=${row.original.variantId}` : ""
          }`}
        >
          <History className="size-3.5" /> History
        </Link>
      </Button>
    ),
  },
];

export default function WarehouseDetail({ id }: { id: string }) {
  const { can } = usePermissions();
  const [editing, setEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 });

  const { data: detail, isLoading, isError } = useQuery({
    queryKey: ["warehouse", id],
    queryFn: () => getWarehouseById(id),
    retry: false,
  });
  const warehouse = detail?.data;

  const { data: stockResponse, isFetching } = useQuery({
    queryKey: ["warehouse", id, "stock", searchTerm, lowOnly, pagination.pageIndex, pagination.pageSize],
    queryFn: () =>
      getWarehouseStock(id, {
        page: String(pagination.pageIndex + 1),
        limit: String(pagination.pageSize),
        ...(searchTerm && { searchTerm }),
        ...(lowOnly && { lowOnly: "true" }),
      }),
    enabled: Boolean(warehouse),
  });
  const threshold = (stockResponse?.meta as { threshold?: number } | undefined)?.threshold;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }
  if (isError || !warehouse) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed">
        <p className="text-muted-foreground">Warehouse not found.</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/dashboard/warehouses">Back to warehouses</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-1.5">
        <Link href="/admin/dashboard/warehouses">
          <ArrowLeft className="size-4" /> Warehouses
        </Link>
      </Button>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-sm md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight">{warehouse.name}</h2>
            {warehouse.isDefault && (
              <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/10 text-primary">
                <Star className="size-3" /> Default
              </Badge>
            )}
            {!warehouse.isActive && <Badge variant="secondary">Inactive</Badge>}
          </div>
          <div className="flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:gap-x-5">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5 text-muted-foreground" /> {warehouse.address}
            </span>
            {warehouse.phone && (
              <span className="flex items-center gap-1.5">
                <Phone className="size-3.5 text-muted-foreground" /> {warehouse.phone}
              </span>
            )}
            {warehouse.email && (
              <span className="flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" /> {warehouse.email}
              </span>
            )}
          </div>
        </div>
        {can("warehouse.manage") && (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setEditing(true)}>
            <Pencil className="size-4" /> Edit
          </Button>
        )}
      </div>

      <StockSummaryCards summary={warehouse.summary} />

      <div className="space-y-3 rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold">Stock in this warehouse</h3>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={lowOnly}
              onCheckedChange={(v) => {
                setLowOnly(v === true);
                setPagination((p) => ({ ...p, pageIndex: 0 }));
              }}
            />
            Low stock only{threshold !== undefined && ` (≤ ${threshold})`}
          </label>
        </div>
        <DataTable
          columns={columns}
          data={stockResponse?.data ?? []}
          isLoading={isFetching}
          emptyMessage={lowOnly ? "Nothing is low on stock here." : "This warehouse holds no stock yet."}
          pagination={{ state: pagination, onPaginationChange: setPagination }}
          meta={stockResponse?.meta}
          search={{
            initialValue: searchTerm,
            placeholder: "Search product, variant or SKU...",
            debounceMs: 500,
            onDebouncedChange: (value) => {
              setSearchTerm(value);
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            },
          }}
        />
      </div>

      {editing && (
        <WarehouseFormModal open onOpenChange={(open) => !open && setEditing(false)} warehouse={warehouse} />
      )}
    </div>
  );
}
