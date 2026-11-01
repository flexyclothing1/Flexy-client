// Money fields from Prisma Decimals arrive as strings ("1500.5")

export interface IWarehouse {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string;
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  itemCount?: number;
  totalQty?: number;
}

export interface IWarehouseOption {
  id: string;
  name: string;
  isDefault: boolean;
}

export interface IStockSummary {
  items: number;
  totalQty: number;
  costValue: number;
  priceValue: number;
}

export interface IWarehouseDetail extends IWarehouse {
  summary: IStockSummary;
}

export interface IWarehouseStockRow {
  id: string;
  productId: string;
  variantId: string | null;
  name: string;
  image: string | null;
  combination: string | null;
  code: string | null;
  qty: number;
  cost: number;
  price: number;
  costValue: number;
  priceValue: number;
  isLow: boolean;
}

export interface IProductWarehouseStock {
  warehouses: IWarehouseOption[];
  lines: {
    variantId: string | null;
    combination: string | null;
    stocks: { warehouseId: string; qty: number }[];
    total: number;
  }[];
}

// A product / variant offered by the picker in stock documents
export interface IStockItem {
  productId: string;
  variantId: string | null;
  name: string;
  combination: string | null;
  code: string | null;
  image: string | null;
  cost: number;
  qty: number; // stock in the chosen warehouse
}

export type StockMoveType =
  | "OPENING"
  | "PURCHASE"
  | "PURCHASE_RETURN"
  | "SALE"
  | "SALE_RETURN"
  | "TRANSFER_OUT"
  | "TRANSFER_IN"
  | "ADJUSTMENT_PLUS"
  | "ADJUSTMENT_MINUS";

export interface IStockMovementRow {
  id: string;
  date: string;
  type: StockMoveType;
  warehouse: string;
  variantId: string | null;
  combination: string | null;
  qty: number;
  sourceType: string;
  sourceId: string;
  reference: string | null;
  note: string | null;
  balance: number;
}

export interface IStockMovementReport {
  product: { id: string; name: string; sku: string | null; variant: string | null };
  opening: number;
  rows: IStockMovementRow[];
  closing: number;
  truncated: boolean;
}

export type TransferStatus = "PENDING" | "SENT" | "COMPLETED";

interface IDocumentProduct {
  product: { id: string; name: string; sku: string | null; images: string[]; purchasePrice?: number };
  variant: { id: string; combination: string; sku: string | null; purchasePrice?: number } | null;
}

export interface ITransferItem extends IDocumentProduct {
  id: string;
  productId: string;
  variantId: string | null;
  qty: number;
  netUnitCost: string;
  taxRate: string;
  tax: string;
  total: string;
}

export interface ITransfer {
  id: string;
  referenceNo: string;
  date: string;
  status: TransferStatus;
  fromWarehouseId: string;
  toWarehouseId: string;
  fromWarehouse: { id: string; name: string };
  toWarehouse: { id: string; name: string };
  itemCount: number;
  totalQty: number;
  totalTax: string;
  totalCost: string;
  shippingCost: string;
  grandTotal: string;
  note: string | null;
  createdBy: { id: string; name: string } | null;
  createdAt: string;
  items?: ITransferItem[];
}

export interface ITransferPayload {
  date: string;
  status: TransferStatus;
  fromWarehouseId: string;
  toWarehouseId: string;
  shippingCost: number;
  note: string | null;
  items: { productId: string; variantId: string | null; qty: number; unitCost: number; taxRate: number }[];
}

export type AdjustmentAction = "ADD" | "SUBTRACT";

export interface IAdjustmentItem extends IDocumentProduct {
  id: string;
  productId: string;
  variantId: string | null;
  qty: number;
  action: AdjustmentAction;
}

export interface IAdjustment {
  id: string;
  referenceNo: string;
  date: string;
  warehouseId: string;
  warehouse: { id: string; name: string };
  stockCountId: string | null;
  stockCount: { id: string; referenceNo: string } | null;
  itemCount: number;
  totalQty: number;
  note: string | null;
  createdBy: { id: string; name: string } | null;
  createdAt: string;
  items?: IAdjustmentItem[];
}

export interface IAdjustmentPayload {
  date: string;
  warehouseId: string;
  stockCountId?: string | null;
  note: string | null;
  items: { productId: string; variantId: string | null; qty: number; action: AdjustmentAction }[];
}

export type StockCountType = "FULL" | "PARTIAL";

export interface IStockCount {
  id: string;
  referenceNo: string;
  warehouseId: string;
  warehouse: { id: string; name: string };
  type: StockCountType;
  categoryIds: string[];
  brandIds: string[];
  finalizedAt: string | null;
  isAdjusted: boolean;
  note: string | null;
  createdBy: { id: string; name: string } | null;
  adjustments: { id: string; referenceNo: string }[];
  createdAt: string;
}

export interface IStockCountDifferenceRow {
  productId: string;
  variantId: string | null;
  name: string;
  variant: string | null;
  code: string | null;
  expected: number;
  counted: number;
  difference: number;
  unitCost: number;
  costImpact: number;
}

export interface IStockCountDifferences {
  stockCount?: { id: string; referenceNo: string; warehouse: { id: string; name: string }; isAdjusted: boolean };
  rows: IStockCountDifferenceRow[];
  countedItems: number;
  totalItems: number;
  unmatchedRows: number[];
  totalCostImpact: number;
}

export interface ICsvImportResult {
  total: number;
  created: number;
  updated: number;
  failed: number;
  results: { row: number; name?: string; companyName?: string; status: "created" | "updated" | "error"; message?: string }[];
}
