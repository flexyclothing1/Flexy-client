"use client";

import { ApiResponse } from "@/types/api.types";
import { useQuery } from "@tanstack/react-query";
import { PaginationState } from "@tanstack/react-table";
import { useState } from "react";

// Paged list with search and extra filters, kept in component state.
// Spread `tableProps` into <DataTable />.
export function useErpList<T>(
  key: string,
  fetcher: (params: Record<string, string>) => Promise<ApiResponse<T[]>>,
  filters: Record<string, string | undefined> = {},
  { pageSize = 10, searchPlaceholder = "Search..." } = {},
) {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize });
  const [searchTerm, setSearchTerm] = useState("");
  const [lastFilters, setLastFilters] = useState(JSON.stringify(filters));

  // New filters start again from the first page
  const filterKey = JSON.stringify(filters);
  if (filterKey !== lastFilters) {
    setLastFilters(filterKey);
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }

  const params: Record<string, string> = {
    page: String(pagination.pageIndex + 1),
    limit: String(pagination.pageSize),
    ...(searchTerm && { searchTerm }),
    ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== "")),
  } as Record<string, string>;

  const query = useQuery({ queryKey: [key, params], queryFn: () => fetcher(params) });

  return {
    query,
    rows: query.data?.data ?? [],
    tableProps: {
      data: query.data?.data ?? [],
      isLoading: query.isLoading || query.isFetching,
      meta: query.data?.meta,
      pagination: { state: pagination, onPaginationChange: setPagination },
      search: {
        initialValue: searchTerm,
        placeholder: searchPlaceholder,
        debounceMs: 400,
        onDebouncedChange: (value: string) => {
          setSearchTerm(value);
          setPagination((p) => ({ ...p, pageIndex: 0 }));
        },
      },
    },
  };
}
