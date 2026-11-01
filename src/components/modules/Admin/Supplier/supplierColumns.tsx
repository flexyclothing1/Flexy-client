"use client";

import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ISupplier } from "@/types/supplier.types";
import { ColumnDef } from "@tanstack/react-table";
import { Factory } from "lucide-react";
import Link from "next/link";

export const formatTaka = (value: string | number) =>
  `৳${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const supplierSelectColumn: ColumnDef<ISupplier> = {
  id: "select",
  header: ({ table }) => (
    <Checkbox
      checked={
        table.getIsAllPageRowsSelected() ||
        (table.getIsSomePageRowsSelected() && "indeterminate")
      }
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      aria-label="Select all"
      className="translate-y-[2px]"
    />
  ),
  cell: ({ row }) => (
    <Checkbox
      checked={row.getIsSelected()}
      onCheckedChange={(value) => row.toggleSelected(!!value)}
      aria-label="Select row"
      className="translate-y-[2px]"
    />
  ),
  enableSorting: false,
  enableHiding: false,
};

export const supplierColumns: ColumnDef<ISupplier>[] = [
  {
    accessorKey: "companyName",
    header: "Supplier",
    cell: ({ row }) => {
      const supplier = row.original;
      return (
        <Link
          href={`/admin/dashboard/suppliers/${supplier.id}`}
          className="flex items-center gap-3 hover:underline"
        >
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
            {supplier.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={supplier.image} alt={supplier.companyName} className="h-full w-full object-cover" />
            ) : (
              <Factory className="size-4 text-muted-foreground" />
            )}
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-semibold">{supplier.companyName}</span>
            <span className="truncate text-xs text-muted-foreground">{supplier.name}</span>
          </div>
        </Link>
      );
    },
  },
  {
    accessorKey: "vatNumber",
    header: "VAT No.",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="font-mono text-xs">{row.original.vatNumber || "—"}</span>
    ),
  },
  {
    accessorKey: "email",
    header: "Contact",
    cell: ({ row }) => (
      <div className="flex flex-col text-sm">
        <span>{row.original.phone}</span>
        <span className="text-xs text-muted-foreground">{row.original.email}</span>
      </div>
    ),
  },
  {
    accessorKey: "city",
    header: "Address",
    cell: ({ row }) => (
      <div className="flex max-w-[220px] flex-col text-sm">
        <span className="truncate">{row.original.address}</span>
        <span className="text-xs text-muted-foreground">
          {[row.original.city, row.original.country].filter(Boolean).join(", ")}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "openingBalance",
    header: "Opening Bal.",
    cell: ({ row }) => (
      <span className="font-semibold">{formatTaka(row.original.openingBalance)}</span>
    ),
  },
  {
    accessorKey: "isActive",
    header: "Status",
    cell: ({ row }) =>
      row.original.isActive ? (
        <Badge variant="outline" className="border-green-200 bg-green-500/10 text-green-600">
          Active
        </Badge>
      ) : (
        <Badge variant="secondary">Inactive</Badge>
      ),
  },
];
