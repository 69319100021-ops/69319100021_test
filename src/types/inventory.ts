import { Timestamp } from 'firebase/firestore';

export const BOOTSTRAPPED_ADMIN_EMAIL = '69319100021@intrachai.ac.th';
export const MAIN_STORE_ID = 'main-store';

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
 */
export const SCHEMA_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  emailMaxLength: 254,
  displayNameMaxLength: 100,
  storeNameMaxLength: 120,
  skuMaxLength: 40,
  skuPattern: /^[a-zA-Z0-9_\-\.]+$/,
  barcodeMaxLength: 64,
  barcodePattern: /^[a-zA-Z0-9_\-\.]+$/,
  productNameMaxLength: 160,
  categoryMaxLength: 60,
  unitMaxLength: 30,
  locationMaxLength: 60,
  noteMaxLength: 400,
  reasonMaxLength: 200,
  referenceNoMaxLength: 60,
  maxQuantity: 10_000_000,
  maxPrice: 100_000_000,
} as const;

export type MemberRole = 'owner' | 'admin' | 'staff';
export type MemberStatus = 'active' | 'pending' | 'disabled';
export type TransactionType = 'IN' | 'OUT' | 'ADJUST';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  defaultStoreId: string;
  updatedAt: Timestamp;
}

export interface Store {
  id: string;
  name: string;
  ownerId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StoreMember {
  uid: string;
  storeId: string;
  displayName: string;
  role: MemberRole;
  status: MemberStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Product {
  id: string;
  storeId: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  quantity: number;
  minStock: number;
  targetStock: number;
  costPrice: number;
  sellPrice: number;
  note: string;
  createdBy: string;
  updatedBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StockTransaction {
  id: string;
  storeId: string;
  productId: string;
  productName: string;
  barcode: string;
  sku: string;
  type: TransactionType;
  delta: number;
  previousQty: number;
  newQty: number;
  unit: string;
  reason: string;
  referenceNo: string;
  performedBy: string;
  performedByName: string;
  createdAt: Timestamp;
}

export interface ProductFormInput {
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  quantity: number;
  minStock: number;
  targetStock: number;
  costPrice: number;
  sellPrice: number;
  note: string;
}

export type StockHealthStatus = 'out' | 'low' | 'normal';

export function getStockHealth(product: Pick<Product, 'quantity' | 'minStock'>): StockHealthStatus {
  if (product.quantity <= 0) return 'out';
  if (product.quantity <= product.minStock) return 'low';
  return 'normal';
}

export function sanitizeCode(value: string, maxLen: number): string {
  return value.trim().replace(/[^a-zA-Z0-9_\-\.]/g, '').slice(0, maxLen);
}

export function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}
