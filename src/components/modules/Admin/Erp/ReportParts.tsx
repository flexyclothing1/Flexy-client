"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { Download, Loader2, Printer } from "lucide-react";
import { ReactNode, useState } from "react";
import { downloadCsv } from "./erpUtils";

// Page title block used by the ERP pages
export function ErpPageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

// From / to date inputs with an Apply button
export function DateRangeBar({
  from,
  to,
  onApply,
  children,
  required = false,
}: {
  from: string;
  to: string;
  onApply: (from: string, to: string) => void;
  children?: ReactNode;
  required?: boolean;
}) {
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);
  return (
    <div className="flex flex-wrap items-end gap-2 print:hidden">
      <div className="space-y-1">
        <Label className="text-xs">From</Label>
        <Input type="date" value={f} onChange={(e) => setF(e.target.value)} className="h-9 w-[150px]" />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">To</Label>
        <Input type="date" value={t} onChange={(e) => setT(e.target.value)} className="h-9 w-[150px]" />
      </div>
      {children}
      <Button size="sm" onClick={() => onApply(f, t)} disabled={required && (!f || !t)}>
        Apply
      </Button>
      {!required && (from || to) && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setF("");
            setT("");
            onApply("", "");
          }}
        >
          Clear
        </Button>
      )}
    </div>
  );
}

// CSV export + print for a report
export function ExportButtons({ filename, rows }: { filename: string; rows: () => Record<string, unknown>[] }) {
  return (
    <div className="flex gap-2 print:hidden">
      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => downloadCsv(filename, rows())}>
        <Download className="size-4" /> CSV
      </Button>
      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => window.print()}>
        <Printer className="size-4" /> Print / PDF
      </Button>
    </div>
  );
}

export function StatCard({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "good" | "bad" | "primary" }) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-4 shadow-sm",
        tone === "primary" && "border-primary/40 bg-primary/5",
      )}
    >
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 text-lg font-bold",
          tone === "good" && "text-green-600",
          tone === "bad" && "text-red-600",
          tone === "primary" && "text-primary",
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export interface SimpleColumn<T> {
  header: string;
  cell: (row: T, index: number) => ReactNode;
  align?: "right" | "center";
  className?: string;
}

// Plain table for reports and small lists (no paging)
export function SimpleTable<T>({
  columns,
  rows,
  rowKey,
  empty = "Nothing to show.",
  footer,
  isLoading,
  minWidth = 640,
}: {
  columns: SimpleColumn<T>[];
  rows: T[];
  rowKey: (row: T, index: number) => string;
  empty?: string;
  footer?: ReactNode;
  isLoading?: boolean;
  minWidth?: number;
}) {
  const align = (a?: "right" | "center") => (a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left");
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm" style={{ minWidth }}>
        <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
          <tr>
            {columns.map((c) => (
              <th key={c.header} className={cn("px-3 py-2 font-semibold", align(c.align), c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className="px-3 py-10 text-center">
                <Loader2 className="mx-auto size-6 animate-spin text-muted-foreground" />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-3 py-10 text-center text-muted-foreground">
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={rowKey(row, i)} className="border-t">
                {columns.map((c) => (
                  <td key={c.header} className={cn("px-3 py-2", align(c.align), c.className)}>
                    {c.cell(row, i)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
        {footer && !isLoading && rows.length > 0 && <tfoot className="border-t bg-muted/40 font-semibold">{footer}</tfoot>}
      </table>
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-3 rounded-xl border bg-card p-4 shadow-sm", className)}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title && <h3 className="text-base font-semibold">{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly T[] | { value: T; label: string }[]; value: T; onChange: (tab: T) => void }) {
  const items = (tabs as (T | { value: T; label: string })[]).map((t) => (typeof t === "string" ? { value: t, label: t } : t));
  return (
    <div className="flex gap-1 overflow-x-auto border-b print:hidden">
      {items.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={cn(
            "-mb-px whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold transition-colors",
            value === t.value ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
