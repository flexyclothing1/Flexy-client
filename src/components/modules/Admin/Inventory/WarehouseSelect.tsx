"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getWarehouseOptions } from "@/services/inventory.services";
import { useQuery } from "@tanstack/react-query";

export const useWarehouseOptions = () =>
  useQuery({
    queryKey: ["warehouses", "options"],
    queryFn: async () => (await getWarehouseOptions()).data ?? [],
    staleTime: 60_000,
  });

const ALL = "__all__";

// Active warehouses, default first. allowAll adds an "All warehouses" entry (value "").
export default function WarehouseSelect({
  value,
  onChange,
  placeholder = "Select a warehouse",
  allowAll = false,
  excludeId,
  disabled,
  className,
}: {
  value: string;
  onChange: (id: string) => void;
  placeholder?: string;
  allowAll?: boolean;
  excludeId?: string;
  disabled?: boolean;
  className?: string;
}) {
  const { data: warehouses = [], isLoading } = useWarehouseOptions();

  return (
    <Select
      value={value || (allowAll ? ALL : "")}
      onValueChange={(v) => onChange(v === ALL ? "" : v)}
      disabled={disabled || isLoading}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder={isLoading ? "Loading..." : placeholder} />
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value={ALL}>All warehouses</SelectItem>}
        {warehouses
          .filter((w) => w.id !== excludeId)
          .map((w) => (
            <SelectItem key={w.id} value={w.id}>
              {w.name}
              {w.isDefault ? " (default)" : ""}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}
