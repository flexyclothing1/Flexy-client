export interface IExpenseCategory {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
  shopId: string;
  createdAt: string;
  updatedAt: string;
}

export interface IExpense {
  id: string;
  referenceNo: string;
  name: string;
  amount: string | number;
  note?: string | null;
  date: string;
  categoryId: string;
  category: { id: string; name: string; code?: string };
  accountId: string | null;
  account: { id: string; name: string; accountNo: string } | null;
  warehouseId: string | null;
  warehouse: { id: string; name: string } | null;
  createdBy: { id: string; name: string } | null;
  shopId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateExpenseCategoryPayload {
  name: string;
  code?: string;
}

export interface IUpdateExpenseCategoryPayload {
  name?: string;
  code?: string;
  isActive?: boolean;
}

export interface ICreateExpensePayload {
  categoryId: string;
  name: string;
  amount: number;
  note?: string | null;
  date: string;
  accountId?: string | null;
  warehouseId?: string | null;
}

export type IUpdateExpensePayload = Partial<ICreateExpensePayload>;

export interface IExpenseReportSummary {
  today: number;
  yesterday: number;
  thisWeek: number;
  lastWeek: number;
  thisMonth: number;
  lastMonth: number;
  allTime: number;
}
