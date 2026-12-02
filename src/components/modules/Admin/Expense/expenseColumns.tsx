"use client";

import { Badge } from "@/components/ui/badge";
import { IExpense } from "@/types/expense.types";
import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

export const expenseColumns: ColumnDef<IExpense>[] = [
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => (
      <div className="whitespace-nowrap text-xs text-muted-foreground">{format(new Date(row.original.date), "MMM d, yyyy")}</div>
    ),
  },
  {
    accessorKey: "referenceNo",
    header: "Reference",
    cell: ({ row }) => <span className="font-mono text-xs font-bold">{row.original.referenceNo}</span>,
  },
  {
    accessorKey: "name",
    header: "Expense",
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="font-semibold">{row.original.name}</span>
        {row.original.note && <span className="max-w-[220px] truncate text-xs text-muted-foreground">{row.original.note}</span>}
      </div>
    ),
  },
  {
    id: "category",
    header: "Category",
    cell: ({ row }) => (
      <Badge variant="outline" className="font-semibold">
        {row.original.category?.name}
      </Badge>
    ),
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row }) => <div className="font-bold">৳{Number(row.original.amount).toFixed(2)}</div>,
  },
  {
    id: "account",
    header: "Account",
    cell: ({ row }) => <span className="text-xs">{row.original.account?.name ?? "—"}</span>,
  },
  {
    id: "warehouse",
    header: "Warehouse",
    cell: ({ row }) => <span className="text-xs">{row.original.warehouse?.name ?? "—"}</span>,
  },
];
