// Accounting, purchase, HRM and ERP report types. Money comes from the API as
// Decimal strings ("1250.50"); wrap with Number() before doing maths.

export type Money = string | number;

interface Named {
  id: string;
  name: string;
}

export type PaymentMethod =
  | "CASH"
  | "CARD"
  | "CHEQUE"
  | "BANK"
  | "MOBILE_BANKING"
  | "GIFT_CARD"
  | "DEPOSIT"
  | "OTHER";

// ── Accounting ───────────────────────────────────────────────────────

export interface IMoneyAccount {
  id: string;
  accountNo: string;
  name: string;
  initialBalance: Money;
  balance: Money;
  note: string | null;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface IAccountOption {
  id: string;
  name: string;
  accountNo: string;
  isDefault: boolean;
  balance: Money;
}

export interface IAccountPayload {
  accountNo: string;
  name: string;
  initialBalance: number;
  note: string | null;
  isActive?: boolean;
}

export interface IBalanceSheet {
  rows: {
    id: string;
    name: string;
    accountNo: string;
    isDefault: boolean;
    credit: Money;
    debit: Money;
    balance: Money;
    cachedBalance: Money;
  }[];
  totals: { credit: Money; debit: Money; balance: Money };
}

export interface IAccountStatement {
  account: { id: string; name: string; accountNo: string };
  openingBalance: Money;
  entries: {
    id: string;
    date: string;
    reference: string | null;
    sourceType: string;
    description: string;
    credit: Money;
    debit: Money;
    balance: Money;
  }[];
  totalCredit: Money;
  totalDebit: Money;
  closingBalance: Money;
}

export interface IMoneyTransfer {
  id: string;
  referenceNo: string;
  date: string;
  fromAccountId: string;
  toAccountId: string;
  fromAccount: { id: string; name: string; accountNo: string };
  toAccount: { id: string; name: string; accountNo: string };
  amount: Money;
  note: string | null;
  createdBy: Named | null;
}

export interface IMoneyTransferPayload {
  date: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  note: string | null;
}

export interface IErpSetting {
  staffAccess: "ALL" | "OWN";
  hrmCheckIn: string;
  hrmCheckOut: string;
  paymentAccounts: Record<string, string>;
}

// ── Expenses ─────────────────────────────────────────────────────────

export interface IExpenseCategoryOption {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}

// ── Purchases ────────────────────────────────────────────────────────

export type PurchaseStatus = "ORDERED" | "PENDING" | "PARTIAL" | "RECEIVED";
export type PurchasePaymentStatus = "DUE" | "PARTIAL" | "PAID";
export type TaxMethod = "INCLUDED" | "EXCLUDED";
export type RefundMode = "CASH" | "ADJUST_DUE";

export interface IPurchaseProductItem {
  productId: string;
  variantId: string | null;
  name: string;
  combination: string | null;
  code: string | null;
  image: string | null;
  cost: number;
  qty: number;
  taxMethod: TaxMethod;
  taxRate: number;
}

interface IDocLine {
  id: string;
  productId: string;
  variantId: string | null;
  qty: number;
  unitCost: Money;
  discount: Money;
  taxMethod: TaxMethod;
  taxRate: Money;
  netUnitCost: Money;
  tax: Money;
  total: Money;
  product: { id: string; name: string; sku: string | null; images: string[] };
  variant: { id: string; combination: string; sku: string | null } | null;
}

export interface IPurchaseItem extends IDocLine {
  received: number;
  expireDate: string | null;
}

export interface IPayment {
  id: string;
  reference: string;
  date: string;
  amount: Money;
  change: Money;
  method: PaymentMethod;
  chequeNo: string | null;
  note: string | null;
  accountId: string;
  account: { id: string; name: string; accountNo?: string };
  createdBy?: Named | null;
  purchase?: { id: string; referenceNo: string } | null;
  order?: { id?: string; orderNumber: string | null } | null;
}

export interface IPurchase {
  id: string;
  referenceNo: string;
  date: string;
  supplierId: string | null;
  supplier: { id: string; name: string; companyName: string; email?: string } | null;
  warehouseId: string;
  warehouse: Named;
  status: PurchaseStatus;
  paymentStatus: PurchasePaymentStatus;
  itemCount: number;
  totalQty: number;
  totalReceived: number;
  totalDiscount: Money;
  totalTax: Money;
  totalCost: Money;
  orderTaxRate: Money;
  orderTax: Money;
  orderDiscount: Money;
  shippingCost: Money;
  grandTotal: Money;
  paidAmount: Money;
  note: string | null;
  createdBy: Named | null;
  items?: IPurchaseItem[];
  payments?: IPayment[];
  returns?: { id: string; referenceNo: string; date: string; grandTotal: Money; refundMode: RefundMode }[];
}

export interface IPurchaseLinePayload {
  productId: string;
  variantId: string | null;
  qty: number;
  received?: number;
  unitCost: number;
  discount: number;
  taxRate: number;
  taxMethod: TaxMethod;
  expireDate?: string | null;
}

export interface IPurchasePayload {
  date: string;
  supplierId: string | null;
  warehouseId: string;
  status: PurchaseStatus;
  orderTaxRate: number;
  orderDiscount: number;
  shippingCost: number;
  note: string | null;
  items: IPurchaseLinePayload[];
}

export interface IPaymentPayload {
  date: string;
  amount: number;
  payingAmount?: number;
  accountId: string | null;
  method: PaymentMethod;
  chequeNo: string | null;
  note: string | null;
}

export interface IPurchaseReturn {
  id: string;
  referenceNo: string;
  date: string;
  purchaseId: string | null;
  purchase: { id: string; referenceNo: string } | null;
  supplierId: string | null;
  supplier: { id: string; name: string; companyName: string; email: string } | null;
  warehouseId: string;
  warehouse: Named;
  refundMode: RefundMode;
  accountId: string | null;
  account: { id: string; name: string; accountNo: string } | null;
  itemCount: number;
  totalQty: number;
  totalDiscount: Money;
  totalTax: Money;
  totalCost: Money;
  orderTaxRate: Money;
  orderTax: Money;
  grandTotal: Money;
  returnNote: string | null;
  staffNote: string | null;
  createdBy: Named | null;
  items?: IDocLine[];
}

export interface IPurchaseReturnPayload {
  date: string;
  purchaseId: string | null;
  supplierId: string | null;
  warehouseId: string;
  refundMode: RefundMode;
  accountId: string | null;
  orderTaxRate: number;
  returnNote: string | null;
  staffNote: string | null;
  items: Omit<IPurchaseLinePayload, "received" | "expireDate">[];
}

// ── HRM ──────────────────────────────────────────────────────────────

export interface IDepartment {
  id: string;
  name: string;
  isActive: boolean;
  _count?: { employees: number };
}

export interface IEmployee {
  id: string;
  name: string;
  email: string;
  phone: string;
  departmentId: string;
  department: Named;
  userId: string | null;
  user: { id: string; email: string; status: string; staffRole: Named | null } | null;
  image: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  designation: string | null;
  joiningDate: string | null;
  basicSalary: Money | null;
  isActive: boolean;
}

export interface IEmployeeOption {
  id: string;
  name: string;
  email: string;
  basicSalary: Money | null;
  departmentId: string;
  department: { name: string };
}

export type AttendanceStatus = "PRESENT" | "LATE";

export interface IAttendance {
  id: string;
  date: string;
  employeeId: string;
  employee: { id: string; name: string; department: { name: string } };
  checkIn: string;
  checkOut: string | null;
  status: AttendanceStatus;
  note: string | null;
  createdBy: Named | null;
}

export interface IHoliday {
  id: string;
  userId: string;
  user: { id: string; name: string; email: string };
  fromDate: string;
  toDate: string;
  note: string | null;
  isApproved: boolean;
  approvedBy: Named | null;
  createdAt: string;
}

export interface IMyHolidays {
  month: string;
  approvedDays: string[];
  requests: IHoliday[];
}

export interface IPayroll {
  id: string;
  referenceNo: string;
  date: string;
  month: string | null;
  employeeId: string;
  employee: { id: string; name: string; email: string; department: Named };
  accountId: string;
  account: { id: string; name: string; accountNo: string };
  amount: Money;
  method: PaymentMethod;
  note: string | null;
  createdBy: Named | null;
}

export interface IPayrollPayload {
  date: string;
  month: string | null;
  employeeId: string;
  accountId: string | null;
  amount: number;
  method: PaymentMethod;
  note: string | null;
}

// ── Reports ──────────────────────────────────────────────────────────

export interface IBestSeller {
  productId: string;
  name: string;
  sku: string | null;
  qty: number;
  amount: number;
}

export interface IErpDashboard {
  period: { from: string; to: string };
  kpis: {
    revenue: number;
    saleReturn: number;
    purchase: number;
    purchaseReturn: number;
    profit: number;
    expense: number;
    purchaseDue: number;
    orderCount: number;
  };
  cashFlow: { month: string; received: number; sent: number }[];
  yearly: { month: string; sale: number; purchase: number }[];
  thisMonthMoney: { received: number; sent: number; net: number };
  bestSellers: { monthByQty: IBestSeller[]; yearByQty: IBestSeller[]; yearByAmount: IBestSeller[] };
  lowStock: { id: string; name: string; sku: string | null; stock: number; images: string[] }[];
  topCustomers: { name: string; phone: string; orders: number; amount: number }[];
  recent: {
    orders: {
      id: string;
      orderNumber: string | null;
      fullName: string | null;
      totalAmount: number;
      orderStatus: string;
      paymentStatus: string;
      createdAt: string;
    }[];
    purchases: {
      id: string;
      referenceNo: string;
      date: string;
      grandTotal: Money;
      status: PurchaseStatus;
      paymentStatus: PurchasePaymentStatus;
      supplier: { companyName: string } | null;
    }[];
    payments: {
      id: string;
      reference: string;
      date: string;
      amount: Money;
      method: PaymentMethod;
      order: { orderNumber: string | null } | null;
      purchase: { referenceNo: string } | null;
    }[];
  };
}

export interface IMethodRow {
  method: PaymentMethod;
  count: number;
  amount: number;
}

export interface IErpProfitLoss {
  sale: { count: number; total: number; paid: number; tax: number };
  saleReturn: { count: number; total: number };
  purchase: { count: number; total: number; paid: number; tax: number };
  purchaseReturn: { count: number; total: number; tax: number };
  expense: { count: number; total: number };
  payroll: { count: number; total: number };
  profit: { gross: number; net: number; cogsRevenue: number; cogs: number; grossByCogs: number };
  paymentReceived: { count: number; amount: number; byMethod: IMethodRow[] };
  paymentSent: { count: number; amount: number; byMethod: IMethodRow[] };
  cashInHand: number;
  perWarehouse: {
    id: string;
    name: string;
    sale: number;
    saleReturn: number;
    purchase: number;
    purchaseReturn: number;
    expense: number;
    profit: number;
  }[];
}

export interface IPeriodReport {
  year: number;
  month: number | null;
  rows: ({ key: string; count: number } & Record<string, number | string>)[];
  totals: Record<string, number>;
}
