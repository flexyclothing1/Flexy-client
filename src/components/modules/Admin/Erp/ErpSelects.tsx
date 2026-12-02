"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getAccountOptions, getDepartmentOptions, getEmployeeOptions } from "@/services/erp.services";
import { searchSuppliers } from "@/services/supplier.services";
import { PaymentMethod } from "@/types/erp.types";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatTaka, PAYMENT_METHODS } from "./erpUtils";

const ALL = "__all__";

export const useAccountOptions = () =>
  useQuery({
    queryKey: ["accounts", "options"],
    queryFn: async () => (await getAccountOptions()).data ?? [],
    staleTime: 30_000,
  });

export const useDepartmentOptions = () =>
  useQuery({
    queryKey: ["departments", "options"],
    queryFn: async () => (await getDepartmentOptions()).data ?? [],
    staleTime: 60_000,
  });

export const useEmployeeOptions = (departmentId?: string) =>
  useQuery({
    queryKey: ["employees", "options", departmentId ?? ""],
    queryFn: async () => (await getEmployeeOptions(departmentId)).data ?? [],
    staleTime: 60_000,
  });

// The default account (first in the list) is a sensible preselection
export const useDefaultAccountId = () => useAccountOptions().data?.[0]?.id ?? "";

export function AccountSelect({
  value,
  onChange,
  allowAll = false,
  excludeId,
  showBalance = true,
  placeholder = "Select an account",
  className,
}: {
  value: string;
  onChange: (id: string) => void;
  allowAll?: boolean;
  excludeId?: string;
  showBalance?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const { data: accounts = [], isLoading } = useAccountOptions();
  return (
    <Select value={value || (allowAll ? ALL : "")} onValueChange={(v) => onChange(v === ALL ? "" : v)} disabled={isLoading}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={isLoading ? "Loading..." : accounts.length ? placeholder : "No accounts yet"} />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value={ALL}>All accounts</SelectItem>}
        {accounts
          .filter((a) => a.id !== excludeId)
          .map((a) => (
            <SelectItem key={a.id} value={a.id}>
              {a.name} ({a.accountNo}){a.isDefault ? " · default" : ""}
              {showBalance ? ` · ${formatTaka(a.balance)}` : ""}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}

export function DepartmentSelect({
  value,
  onChange,
  allowAll = false,
  className,
}: {
  value: string;
  onChange: (id: string) => void;
  allowAll?: boolean;
  className?: string;
}) {
  const { data = [], isLoading } = useDepartmentOptions();
  return (
    <Select value={value || (allowAll ? ALL : "")} onValueChange={(v) => onChange(v === ALL ? "" : v)} disabled={isLoading}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={isLoading ? "Loading..." : "Select a department"} />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value={ALL}>All departments</SelectItem>}
        {data.map((d) => (
          <SelectItem key={d.id} value={d.id}>
            {d.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function EmployeeSelect({
  value,
  onChange,
  allowAll = false,
  className,
}: {
  value: string;
  onChange: (id: string) => void;
  allowAll?: boolean;
  className?: string;
}) {
  const { data = [], isLoading } = useEmployeeOptions();
  return (
    <Select value={value || (allowAll ? ALL : "")} onValueChange={(v) => onChange(v === ALL ? "" : v)} disabled={isLoading}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={isLoading ? "Loading..." : "Select an employee"} />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value={ALL}>All employees</SelectItem>}
        {data.map((e) => (
          <SelectItem key={e.id} value={e.id}>
            {e.name} · {e.department.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function PaymentMethodSelect({
  value,
  onChange,
  className,
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as PaymentMethod)}>
      <SelectTrigger className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((m) => (
          <SelectItem key={m} value={m}>
            {PAYMENT_METHODS[m]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// Async supplier search (active suppliers). `label` shows the current choice.
export function SupplierSelect({
  value,
  label,
  onChange,
  placeholder = "Search supplier...",
}: {
  value: string;
  label?: string | null;
  onChange: (id: string, label: string | null) => void;
  placeholder?: string;
}) {
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(term.trim()), 300);
    return () => clearTimeout(id);
  }, [term]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const { data: suppliers = [], isFetching } = useQuery({
    queryKey: ["suppliers", "search", debounced],
    queryFn: async () => (await searchSuppliers(debounced)).data ?? [],
    enabled: open,
  });

  if (value) {
    return (
      <div className="flex h-9 items-center justify-between rounded-md border bg-muted/30 px-3 text-sm">
        <span className="truncate font-medium">{label || "Selected supplier"}</span>
        <button type="button" onClick={() => onChange("", null)} className="text-muted-foreground hover:text-foreground" aria-label="Clear supplier">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        className="pl-9"
      />
      {isFetching && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      {open && (
        <div className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border bg-popover shadow-lg">
          {suppliers.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-muted-foreground">
              {isFetching ? "Searching..." : "No matching suppliers."}
            </p>
          ) : (
            suppliers.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onChange(s.id, s.companyName);
                  setTerm("");
                  setOpen(false);
                }}
                className="flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-accent"
              >
                <span className="font-medium">{s.companyName}</span>
                <span className="text-xs text-muted-foreground">
                  {s.name} · {s.phone}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
