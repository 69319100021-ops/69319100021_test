import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Barcode,
  CheckCircle2,
  Pencil,
  Plus,
  ScanBarcode,
  Search,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { getStockHealth, Product, StockHealthStatus, TransactionType } from '../types/inventory';

interface InventoryTableViewProps {
  products: Product[];
  loading: boolean;
  isAdmin: boolean;
  seeding: boolean;
  onSeedSamples: () => Promise<void>;
  onAddNew: () => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => Promise<void>;
  onOpenMovement: (product: Product, type: TransactionType) => void;
  onOpenScanner: () => void;
  onShowBarcodeLabel: (product: Product) => void;
}

export function InventoryTableView({
  products,
  loading,
  isAdmin,
  seeding,
  onSeedSamples,
  onAddNew,
  onEdit,
  onDelete,
  onOpenMovement,
  onOpenScanner,
  onShowBarcodeLabel,
}: InventoryTableViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | StockHealthStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter !== 'all' && getStockHealth(p) !== statusFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
    });
  }, [products, search, statusFilter, categoryFilter]);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อสินค้า, SKU, Barcode หรือชั้นวาง..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="all">ทุกหมวดหมู่</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'normal', label: 'ปกติ' },
              { id: 'low', label: 'ใกล้หมด' },
              { id: 'out', label: 'สินค้าหมด' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as 'all' | StockHealthStatus)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
          >
            <ScanBarcode className="w-4 h-4 text-blue-700" />
            สแกนค้นหา
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              เพิ่มสินค้าใหม่
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      {products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-base font-bold text-slate-900 mb-1">คลังสินค้ายังว่างอยู่</p>
          <p className="text-xs text-slate-500 mb-5">เพิ่มสินค้าใหม่หรือโหลดรายการตัวอย่างเพื่อเริ่มต้นจัดการสต็อก</p>
          {isAdmin && (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onAddNew}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
              >
                เพิ่มสินค้าใหม่
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedSamples}
                className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
              >
                {seeding ? 'กำลังโหลด...' : 'โหลดสินค้าตัวอย่าง 8 รายการ'}
              </button>
            </div>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-900">ไม่พบรายการสินค้าที่ตรงกับเงื่อนไข</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setCategoryFilter('all');
            }}
            className="mt-3 text-xs font-semibold text-blue-700 hover:underline"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">สินค้าและรหัส</th>
                  <th className="py-3 px-4">หมวดหมู่ · ชั้นวาง</th>
                  <th className="py-3 px-4 text-right">คงเหลือ</th>
                  <th className="py-3 px-4 text-right">ขั้นต่ำ</th>
                  <th className="py-3 px-4 text-right">ราคาขาย</th>
                  <th className="py-3 px-4">สถานะสต็อก</th>
                  <th className="py-3 px-4 text-right">จัดการสต็อก</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => {
                  const health = getStockHealth(item);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900 leading-snug">{item.name}</p>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">
                          {item.sku} · {item.barcode}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.category} · {item.location}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {item.quantity.toLocaleString()}{' '}
                        <span className="text-xs font-sans font-normal text-slate-500">{item.unit}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {item.minStock.toLocaleString()} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        ฿{item.sellPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {health === 'out' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                            <XCircle className="w-3.5 h-3.5" />
                            สินค้าหมด
                          </span>
                        ) : health === 'low' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            ใกล้หมด
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            ปกติ
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenMovement(item, 'IN')}
                            title="รับเข้าสินค้า"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 border border-slate-200 rounded-md"
                          >
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                            รับเข้า
                          </button>
                          <button
                            type="button"
                            disabled={item.quantity <= 0}
                            onClick={() => onOpenMovement(item, 'OUT')}
                            title="เบิกจ่ายสินค้า"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40 border border-slate-200 rounded-md"
                          >
                            <ArrowUpFromLine className="w-3.5 h-3.5" />
                            เบิกจ่าย
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenMovement(item, 'ADJUST')}
                            title="ตรวจนับและปรับยอด"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                          >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onShowBarcodeLabel(item)}
                            title="ดูฉลากบาร์โค้ด"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                          >
                            <Barcode className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEdit(item)}
                                title="แก้ไขข้อมูลสินค้า"
                                className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-md"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteId === item.id ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDelete(item);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="px-2 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                                >
                                  ยืนยันลบ
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  title="ลบสินค้า"
                                  className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/50 text-xs text-slate-500 flex items-center justify-between">
            <span>แสดง {filtered.length.toLocaleString()} จากทั้งหมด {products.length.toLocaleString()} รายการ</span>
            <span className="tabular-nums">
              มูลค่ารวมที่แสดง ฿
              {filtered
                .reduce((acc, item) => acc + item.quantity * item.sellPrice, 0)
                .toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
