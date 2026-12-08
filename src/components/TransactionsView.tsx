import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Download, Search, SlidersHorizontal } from 'lucide-react';
import { StockTransaction, TransactionType } from '../types/inventory';

interface TransactionsViewProps {
  transactions: StockTransaction[];
  loading: boolean;
}

function formatDateTime(tx: StockTransaction): string {
  if (!tx.createdAt || typeof tx.createdAt.toDate !== 'function') return 'กำลังบันทึก...';
  return tx.createdAt.toDate().toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TransactionsView({ transactions, loading }: TransactionsViewProps) {
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (!q) return true;
      return (
        tx.productName.toLowerCase().includes(q) ||
        tx.sku.toLowerCase().includes(q) ||
        tx.barcode.toLowerCase().includes(q) ||
        tx.reason.toLowerCase().includes(q) ||
        tx.referenceNo.toLowerCase().includes(q) ||
        tx.performedByName.toLowerCase().includes(q)
      );
    });
  }, [transactions, typeFilter, search]);

  const exportCsv = () => {
    const headers = [
      'วันเวลา',
      'ประเภท',
      'SKU',
      'Barcode',
      'ชื่อสินค้า',
      'ยอดเดิม',
      'เปลี่ยนแปลง',
      'ยอดใหม่',
      'หน่วย',
      'สาเหตุ',
      'เลขที่อ้างอิง',
      'ผู้ทำรายการ',
    ];
    const rows = filtered.map((tx) =>
      [
        `"${formatDateTime(tx)}"`,
        tx.type,
        tx.sku,
        tx.barcode,
        `"${tx.productName.replace(/"/g, '""')}"`,
        tx.previousQty,
        tx.delta,
        tx.newQty,
        tx.unit,
        `"${tx.reason.replace(/"/g, '""')}"`,
        `"${tx.referenceNo.replace(/"/g, '""')}"`,
        `"${tx.performedByName.replace(/"/g, '""')}"`,
      ].join(','),
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stock-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="bg-white border border-slate-200 rounded-xl h-72 animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อสินค้า, เลขเอกสาร, สาเหตุ หรือชื่อพนักงาน..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
            {[
              { id: 'ALL', label: 'ทั้งหมด' },
              { id: 'IN', label: 'รับเข้า' },
              { id: 'OUT', label: 'เบิกจ่าย' },
              { id: 'ADJUST', label: 'ปรับยอด' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id as 'ALL' | TransactionType)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            ส่งออกประวัติ (CSV)
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-900">ไม่พบประวัติการรับเข้า-เบิกจ่ายสินค้า</p>
          <p className="text-xs text-slate-500 mt-1">เมื่อมีการรับเข้า เบิกจ่าย หรือปรับยอดตรวจนับ รายการจะแสดงที่นี่ทันที</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">วันเวลา</th>
                  <th className="py-3 px-4">ประเภท</th>
                  <th className="py-3 px-4">สินค้า</th>
                  <th className="py-3 px-4 text-right">เปลี่ยนแปลง</th>
                  <th className="py-3 px-4 text-right">ยอดก่อน → หลัง</th>
                  <th className="py-3 px-4">สาเหตุ · อ้างอิง</th>
                  <th className="py-3 px-4">ผู้ทำรายการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatDateTime(tx)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {tx.type === 'IN' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <ArrowDownToLine className="w-3.5 h-3.5" />
                          รับเข้า
                        </span>
                      ) : tx.type === 'OUT' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <ArrowUpFromLine className="w-3.5 h-3.5" />
                          เบิกจ่าย
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          ปรับยอด
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{tx.productName}</p>
                      <p className="text-xs font-mono text-slate-500">
                        {tx.sku} · {tx.barcode}
                      </p>
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                        tx.delta > 0 ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {tx.delta > 0 ? `+${tx.delta.toLocaleString()}` : tx.delta.toLocaleString()} {tx.unit}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {tx.previousQty.toLocaleString()} →{' '}
                      <span className="font-semibold text-slate-900">{tx.newQty.toLocaleString()}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <p className="text-slate-800">{tx.reason}</p>
                      {tx.referenceNo && <p className="font-mono text-slate-500 mt-0.5">อ้างอิง: {tx.referenceNo}</p>}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {tx.performedByName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
