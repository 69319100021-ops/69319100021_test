import { AlertTriangle, ArrowDownToLine, CheckCircle2, Download, XCircle } from 'lucide-react';
import { getStockHealth, Product, TransactionType } from '../types/inventory';

interface LowStockViewProps {
  products: Product[];
  loading: boolean;
  onOpenMovement: (product: Product, type: TransactionType) => void;
}

export function LowStockView({ products, loading, onOpenMovement }: LowStockViewProps) {
  const alertItems = products
    .filter((p) => getStockHealth(p) !== 'normal')
    .sort((a, b) => a.quantity - b.quantity);

  const exportReorderCsv = () => {
    const headers = [
      'SKU',
      'Barcode',
      'ชื่อสินค้า',
      'หมวดหมู่',
      'คงเหลือปัจจุบัน',
      'จุดสั่งซื้อซ้ำ (Min)',
      'ระดับเป้าหมาย (Target)',
      'แนะนำสั่งซื้อเพิ่ม',
      'หน่วยนับ',
      'ประมาณการต้นทุน (บาท)',
    ];

    const rows = alertItems.map((p) => {
      const reorderQty = Math.max(p.targetStock - p.quantity, p.minStock - p.quantity, 1);
      const estCost = reorderQty * p.costPrice;
      return [
        p.sku,
        p.barcode,
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.category.replace(/"/g, '""')}"`,
        p.quantity,
        p.minStock,
        p.targetStock,
        reorderQty,
        p.unit,
        estCost.toFixed(2),
      ].join(',');
    });

    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reorder-plan-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="bg-white border border-slate-200 rounded-xl h-64 animate-pulse" />;
  }

  const totalReorderCost = alertItems.reduce((sum, p) => {
    const reorderQty = Math.max(p.targetStock - p.quantity, p.minStock - p.quantity, 1);
    return sum + reorderQty * p.costPrice;
  }, 0);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">รายการแจ้งเตือนสินค้าใกล้หมดและแผนสั่งซื้อ</h2>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            พบ {alertItems.length.toLocaleString()} รายการที่ต้องเติมสต็อก · งบประมาณสั่งซื้อโดยประมาณ ฿
            {totalReorderCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>

        {alertItems.length > 0 && (
          <button
            type="button"
            onClick={exportReorderCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            ส่งออกใบสั่งซื้อ (CSV)
          </button>
        )}
      </div>

      {alertItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
          <p className="text-base font-bold text-slate-900">ไม่มีสินค้าใกล้หมดหรือขาดสต็อก</p>
          <p className="text-xs text-slate-500 mt-1">สินค้าทุกรายการมีจำนวนคงเหลือสูงกว่าจุดแจ้งเตือนขั้นต่ำแล้ว</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">ระดับความเร่งด่วน</th>
                  <th className="py-3 px-4">สินค้าและรหัส</th>
                  <th className="py-3 px-4 text-right">คงเหลือ</th>
                  <th className="py-3 px-4 text-right">ขั้นต่ำ (Min)</th>
                  <th className="py-3 px-4 text-right">เป้าหมาย (Target)</th>
                  <th className="py-3 px-4 text-right">แนะนำสั่งเพิ่ม</th>
                  <th className="py-3 px-4 text-right">งบประมาณ (ทุน)</th>
                  <th className="py-3 px-4 text-right">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {alertItems.map((item) => {
                  const health = getStockHealth(item);
                  const reorderQty = Math.max(item.targetStock - item.quantity, item.minStock - item.quantity, 1);
                  const estCost = reorderQty * item.costPrice;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 whitespace-nowrap">
                        {health === 'out' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                            <XCircle className="w-4 h-4" />
                            หมดสต็อก (ด่วน)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="w-4 h-4" />
                            ใกล้หมด
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs font-mono text-slate-500">
                          {item.sku} · {item.barcode}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {item.quantity.toLocaleString()} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {item.minStock.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {item.targetStock.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-blue-700 whitespace-nowrap">
                        +{reorderQty.toLocaleString()} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        ฿{estCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenMovement(item, 'IN')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
                        >
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          รับสินค้าเข้า
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
