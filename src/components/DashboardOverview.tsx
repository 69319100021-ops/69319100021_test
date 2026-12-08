import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  CheckCircle2,
  Package,
  Plus,
  ScanBarcode,
  XCircle,
} from 'lucide-react';
import { getStockHealth, Product, StockTransaction, TransactionType } from '../types/inventory';

interface DashboardOverviewProps {
  products: Product[];
  transactions: StockTransaction[];
  loading: boolean;
  isAdmin: boolean;
  seeding: boolean;
  onSeedSamples: () => Promise<void>;
  onOpenScanner: () => void;
  onOpenMovement: (product: Product, type: TransactionType) => void;
  onAddNewProduct: () => void;
  onNavigate: (tab: 'inventory' | 'low-stock' | 'transactions') => void;
}

function formatTime(tx: StockTransaction): string {
  if (!tx.createdAt || typeof tx.createdAt.toDate !== 'function') return 'เมื่อสักครู่';
  return tx.createdAt.toDate().toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function DashboardOverview({
  products,
  transactions,
  loading,
  isAdmin,
  seeding,
  onSeedSamples,
  onOpenScanner,
  onOpenMovement,
  onAddNewProduct,
  onNavigate,
}: DashboardOverviewProps) {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 h-28 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
        </div>
      </div>
    );
  }

  const totalSkus = products.length;
  const totalUnits = products.reduce((sum, p) => sum + p.quantity, 0);
  const lowOrOutItems = products
    .filter((p) => getStockHealth(p) !== 'normal')
    .sort((a, b) => a.quantity - b.quantity);
  const outCount = products.filter((p) => p.quantity <= 0).length;
  const totalInventoryCost = products.reduce((sum, p) => sum + p.quantity * p.costPrice, 0);

  if (totalSkus === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-2xl mx-auto my-8">
        <Package className="w-12 h-12 text-blue-700 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">ยังไม่มีรายการสินค้าในคลัง</h2>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          เริ่มต้นด้วยการเพิ่มรายการสินค้าแรก หรือโหลดข้อมูลตัวอย่างสินค้า 8 รายการเพื่อทดสอบระบบแจ้งเตือนสต็อกต่ำและสแกนบาร์โค้ดแบบ Real-time
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={onAddNewProduct}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                เพิ่มสินค้าชิ้นแรก
              </button>
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedSamples}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg whitespace-nowrap"
              >
                {seeding ? 'กำลังโหลดข้อมูลตัวอย่าง...' : 'โหลดสินค้าตัวอย่าง 8 รายการ'}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">รายการสินค้าทั้งหมด</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {totalSkus.toLocaleString()} <span className="text-xs font-sans font-normal text-slate-500">SKU</span>
          </p>
          <p className="text-xs text-slate-500 mt-2">
            อัปเดตข้อมูลตรงกันทุกอุปกรณ์
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">จำนวนสินค้าคงเหลือรวม</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {totalUnits.toLocaleString()} <span className="text-xs font-sans font-normal text-slate-500">หน่วย</span>
          </p>
          <p className="text-xs text-slate-500 mt-2">
            มูลค่าต้นทุนรวม ฿{totalInventoryCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">สินค้าใกล้หมด / ต้องสั่งซื้อ</p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-1.5 ${
              lowOrOutItems.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {lowOrOutItems.length.toLocaleString()}{' '}
            <span className="text-xs font-sans font-normal text-slate-500">รายการ</span>
          </p>
          <p className="text-xs text-slate-500 mt-2">
            สินค้าหมดสต็อก {outCount} รายการ
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">จุดสแกนทำงานด่วน</p>
            <p className="text-xs text-slate-600 mt-1.5">สแกน Barcode / QR เพื่อรับเข้าหรือตัดสต็อกทันที</p>
          </div>
          <button
            type="button"
            onClick={onOpenScanner}
            className="mt-3 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
          >
            <ScanBarcode className="w-4 h-4" />
            เปิดกล้องสแกนบาร์โค้ด
          </button>
        </div>
      </div>

      {/* Main Split: Low-Stock Priority + Real-Time Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Low Stock Alert Panel */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">รายการแจ้งเตือนสินค้าใกล้หมด</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                รายการที่จำนวนคงเหลือต่ำกว่าหรือเท่ากับจุดสั่งซื้อซ้ำ (Min Stock)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('low-stock')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap"
            >
              <span>วางแผนสั่งซื้อ</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {lowOrOutItems.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900">สต็อกทุกรายการอยู่ในเกณฑ์ปกติ</p>
              <p className="text-xs text-slate-500 mt-1">ยังไม่มีสินค้าที่ต่ำกว่าจุดสั่งซื้อซ้ำ</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowOrOutItems.slice(0, 6).map((item) => {
                const health = getStockHealth(item);
                const recommendedReorder = Math.max(item.targetStock - item.quantity, item.minStock - item.quantity, 1);
                return (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {health === 'out' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                            <XCircle className="w-3.5 h-3.5" />
                            สินค้าหมด
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 shrink-0">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            ใกล้หมด
                          </span>
                        )}
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-xs font-mono text-slate-500">{item.sku}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">{item.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        คงเหลือ {item.quantity.toLocaleString()} {item.unit} · ขั้นต่ำ {item.minStock.toLocaleString()} · แนะนำสั่งเพิ่ม {recommendedReorder.toLocaleString()} {item.unit}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenMovement(item, 'IN')}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 border border-blue-200 bg-blue-50/50 hover:bg-blue-50 rounded-lg whitespace-nowrap shrink-0"
                    >
                      <ArrowDownToLine className="w-3.5 h-3.5" />
                      รับเข้าทันที
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Live Stock Transactions Feed */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">ประวัติรับเข้า-เบิกจ่ายล่าสุด</h2>
              <p className="text-xs text-slate-500 mt-0.5">อัปเดตอัตโนมัติแบบ Real-time</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap"
            >
              <span>ดูทั้งหมด</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600">ยังไม่มีประวัติการเคลื่อนไหวสินค้า</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {transactions.slice(0, 7).map((tx) => (
                <div key={tx.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs">
                      {tx.type === 'IN' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          รับเข้า
                        </span>
                      ) : tx.type === 'OUT' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                          <ArrowUpFromLine className="w-3.5 h-3.5" />
                          เบิกจ่าย
                        </span>
                      ) : (
                        <span className="font-semibold text-blue-700">ปรับยอด</span>
                      )}
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-500 truncate">{tx.performedByName}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate mt-0.5">{tx.productName}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {tx.reason} · {formatTime(tx)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-bold font-mono tabular-nums ${
                        tx.delta > 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {tx.delta > 0 ? `+${tx.delta}` : tx.delta} {tx.unit}
                    </p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">
                      คงเหลือ {tx.newQty.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
