"use client";

import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getAccountStatement, getBalanceSheet } from "@/services/erp.services";
import { IAccountStatement, IBalanceSheet } from "@/types/erp.types";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { AccountSelect, useAccountOptions } from "../Erp/ErpSelects";
import { fmtDate, formatTaka, monthStartInput, n, todayInput } from "../Erp/erpUtils";
import { DateRangeBar, ExportButtons, Panel, SimpleTable, StatCard } from "../Erp/ReportParts";

// One row per active account: credit (money in), debit (money out), balance
export function BalanceSheet() {
  const { data, isLoading } = useQuery({ queryKey: ["accounts", "balance-sheet"], queryFn: getBalanceSheet });
  const sheet: IBalanceSheet | undefined = data?.data;
  const rows = sheet?.rows ?? [];
  const mismatch = rows.some((r) => n(r.balance) !== n(r.cachedBalance));

  return (
    <Panel
      action={
        <ExportButtons
          filename="balance-sheet"
          rows={() => rows.map((r) => ({ Account: r.name, "Account no.": r.accountNo, Credit: n(r.credit), Debit: n(r.debit), Balance: n(r.balance) }))}
        />
      }
    >
      {mismatch && (
        <p className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          <AlertTriangle className="size-4" /> A cached balance differs from the ledger. Run the ledger consistency check on the server.
        </p>
      )}
      <SimpleTable
        isLoading={isLoading}
        rows={rows}
        rowKey={(r) => r.id}
        empty="No active accounts."
        columns={[
          {
            header: "Account",
            cell: (r) => (
              <span className="font-medium">
                {r.name} {r.isDefault && <Badge variant="outline" className="ml-1">Default</Badge>}
              </span>
            ),
          },
          { header: "Account no.", cell: (r) => <span className="font-mono text-xs">{r.accountNo}</span> },
          { header: "Credit (in)", align: "right", cell: (r) => <span className="text-green-600">{formatTaka(r.credit)}</span> },
          { header: "Debit (out)", align: "right", cell: (r) => <span className="text-red-600">{formatTaka(r.debit)}</span> },
          { header: "Balance", align: "right", cell: (r) => <span className="font-bold">{formatTaka(r.balance)}</span> },
        ]}
        footer={
          sheet && (
            <tr>
              <td className="px-3 py-2" colSpan={2}>
                Total
              </td>
              <td className="px-3 py-2 text-right">{formatTaka(sheet.totals.credit)}</td>
              <td className="px-3 py-2 text-right">{formatTaka(sheet.totals.debit)}</td>
              <td className="px-3 py-2 text-right">{formatTaka(sheet.totals.balance)}</td>
            </tr>
          )
        }
      />
    </Panel>
  );
}

// Chronological ledger of one account with a running balance
export function AccountStatement() {
  const { data: accounts = [] } = useAccountOptions();
  const [accountId, setAccountId] = useState("");
  const [range, setRange] = useState({ from: monthStartInput(), to: todayInput() });
  const [type, setType] = useState("all");
  const selected = accountId || accounts[0]?.id || "";

  const { data, isLoading } = useQuery({
    queryKey: ["accounts", "statement", selected, range, type],
    queryFn: () => getAccountStatement({ accountId: selected, ...range, type }),
    enabled: Boolean(selected),
  });
  const statement: IAccountStatement | null | undefined = data?.data;

  return (
    <div className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64 space-y-1">
            <Label className="text-xs">Account</Label>
            <AccountSelect value={selected} onChange={setAccountId} showBalance={false} className="h-9" />
          </div>
          <div className="w-36 space-y-1">
            <Label className="text-xs">Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="credit">Credit (in)</SelectItem>
                <SelectItem value="debit">Debit (out)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DateRangeBar from={range.from} to={range.to} onApply={(from, to) => setRange({ from, to })} />
        </div>
      </Panel>

      {data && !data.success && <p className="text-sm text-red-600">{data.message}</p>}

      {statement && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Opening balance" value={formatTaka(statement.openingBalance)} />
            <StatCard label="Money in" value={formatTaka(statement.totalCredit)} tone="good" />
            <StatCard label="Money out" value={formatTaka(statement.totalDebit)} tone="bad" />
            <StatCard label="Closing balance" value={formatTaka(statement.closingBalance)} tone="primary" />
          </div>
          <Panel
            title={`${statement.account.name} (${statement.account.accountNo})`}
            action={
              <ExportButtons
                filename={`statement-${statement.account.accountNo}`}
                rows={() =>
                  statement.entries.map((e) => ({
                    Date: fmtDate(e.date),
                    Reference: e.reference ?? "",
                    Description: e.description,
                    Credit: n(e.credit),
                    Debit: n(e.debit),
                    Balance: n(e.balance),
                  }))
                }
              />
            }
          >
            <SimpleTable
              isLoading={isLoading}
              rows={statement.entries}
              rowKey={(e) => e.id}
              empty="No transactions in this period."
              columns={[
                { header: "Date", cell: (e) => <span className="whitespace-nowrap text-xs">{fmtDate(e.date)}</span> },
                { header: "Reference", cell: (e) => <span className="font-mono text-xs">{e.reference || "—"}</span> },
                { header: "Description", cell: (e) => e.description },
                { header: "Credit", align: "right", cell: (e) => (n(e.credit) ? <span className="text-green-600">{formatTaka(e.credit)}</span> : "") },
                { header: "Debit", align: "right", cell: (e) => (n(e.debit) ? <span className="text-red-600">{formatTaka(e.debit)}</span> : "") },
                { header: "Balance", align: "right", cell: (e) => <span className="font-semibold">{formatTaka(e.balance)}</span> },
              ]}
            />
          </Panel>
        </>
      )}
      {!selected && accounts.length === 0 && <p className="text-sm text-muted-foreground">Create a money account first.</p>}
    </div>
  );
}
