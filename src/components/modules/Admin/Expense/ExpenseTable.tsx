"use client";

import DataTable from "@/components/shared/table/DataTable";
import { Button } from "@/components/ui/button";
import { getMyExpenses } from "@/services/expense.services";
import { IExpense } from "@/types/expense.types";
import { Download, Plus } from "lucide-react";
import { useState } from "react";
import { AccountSelect } from "../Erp/ErpSelects";
import { downloadCsv, fmtDate, formatTaka, n } from "../Erp/erpUtils";
import { DateRangeBar } from "../Erp/ReportParts";
import { useErpList } from "../Erp/useErpList";
import WarehouseSelect from "../Inventory/WarehouseSelect";
import DeleteExpenseConfirmationDialog from "./DeleteExpenseConfirmationDialog";
import ExpenseFormDialog from "./ExpenseFormDialog";
import { expenseColumns } from "./expenseColumns";

const ExpenseTable = () => {
  const [range, setRange] = useState({ from: "", to: "" });
  const [accountId, setAccountId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");
  const [editing, setEditing] = useState<IExpense | null | "new">(null);
  const [deleting, setDeleting] = useState<IExpense | null>(null);

  const { tableProps, rows } = useErpList("expenses", getMyExpenses, { ...range, accountId, warehouseId }, {
    searchPlaceholder: "Search name, note or reference...",
  });
  const total = rows.reduce((sum, e) => sum + n(e.amount), 0);

  const exportCsv = () =>
    downloadCsv(
      "expenses",
      rows.map((e) => ({
        Date: fmtDate(e.date),
        Reference: e.referenceNo,
        Category: e.category?.name ?? "",
        Name: e.name,
        Amount: n(e.amount),
        Account: e.account?.name ?? "",
        Warehouse: e.warehouse?.name ?? "",
        Note: e.note ?? "",
      })),
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="text-sm font-semibold">
          Total on this page: <span className="text-lg font-bold text-primary">{formatTaka(total)}</span>
        </div>
        <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })}>
          <div className="w-52">
            <AccountSelect value={accountId} onChange={setAccountId} allowAll showBalance={false} className="h-9" />
          </div>
          <div className="w-48">
            <WarehouseSelect value={warehouseId} onChange={setWarehouseId} allowAll className="h-9" />
          </div>
        </DateRangeBar>
      </div>

      <DataTable
        columns={expenseColumns}
        {...tableProps}
        emptyMessage="No expenses found."
        toolbarAction={
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={exportCsv} disabled={rows.length === 0} className="gap-2">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
            <Button size="sm" className="gap-1.5 shadow-md" onClick={() => setEditing("new")}>
              <Plus className="size-4" /> Add Expense
            </Button>
          </div>
        }
        actions={{ onEdit: (e) => setEditing(e), onDelete: (e) => setDeleting(e) }}
      />

      {editing && <ExpenseFormDialog expense={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      <DeleteExpenseConfirmationDialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)} expense={deleting} />
    </div>
  );
};

export default ExpenseTable;
