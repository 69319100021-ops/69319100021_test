import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal, X } from 'lucide-react';
import { Product, SCHEMA_LIMITS, TransactionType } from '../types/inventory';

interface StockMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  initialProduct: Product | null;
  initialType: TransactionType;
  onSubmit: (params: {
    productId: string;
    type: TransactionType;
    amount: number;
    reason: string;
    referenceNo: string;
  }) => Promise<void>;
}

const PRESET_REASONS: Record<TransactionType, string[]> = {
  IN: ['รับเข้าสินค้าจากซัพพลายเออร์', 'รับคืนสินค้าจากลูกค้า', 'โอนย้ายสต็อกเข้าคลัง'],
  OUT: ['เบิกจ่ายขายหน้าร้าน', 'จัดส่งออเดอร์ลูกค้า', 'สินค้าชำรุด / หมดอายุ'],
  ADJUST: ['ตรวจนับสต็อกจริงประจำวัน', 'ปรับปรุงยอดคลาดเคลื่อน'],
};

export function StockMovementModal({
  isOpen,
  onClose,
  products,
  initialProduct,
  initialType,
  onSubmit,
}: StockMovementModalProps) {
  const [selectedId, setSelectedId] = useState('');
  const [type, setType] = useState<TransactionType>('IN');
  const [amount, setAmount] = useState('1');
  const [reason, setReason] = useState(PRESET_REASONS.IN[0]);
  const [referenceNo, setReferenceNo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const targetProduct = initialProduct || products[0] || null;
    setSelectedId(targetProduct?.id || '');
    setType(initialType);
    setAmount(initialType === 'ADJUST' && targetProduct ? String(targetProduct.quantity) : '1');
    setReason(PRESET_REASONS[initialType][0]);
    setReferenceNo('');
  }, [isOpen, initialProduct, initialType, products]);

  if (!isOpen) return null;

  const selectedProduct = products.find((p) => p.id === selectedId) || null;
  const numericAmount = Math.max(0, Math.round(Number(amount) || 0));

  let previewNewQty = selectedProduct?.quantity ?? 0;
  if (selectedProduct) {
    if (type === 'IN') previewNewQty = selectedProduct.quantity + numericAmount;
    else if (type === 'OUT') previewNewQty = selectedProduct.quantity - numericAmount;
    else previewNewQty = numericAmount;
  }

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setReason(PRESET_REASONS[nextType][0]);
    if (nextType === 'ADJUST' && selectedProduct) {
      setAmount(String(selectedProduct.quantity));
    } else if (nextType !== 'ADJUST') {
      setAmount('1');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      setError('กรุณาเลือกสินค้า');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        productId: selectedProduct.id,
        type,
        amount: numericAmount,
        reason: reason.trim() || PRESET_REASONS[type][0],
        referenceNo: referenceNo.trim().slice(0, SCHEMA_LIMITS.referenceNoMaxLength),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกการเคลื่อนไหวสต็อกได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">บันทึกรับเข้า / เบิกจ่าย / ตรวจนับสินค้า</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{error}</div>
          )}

          {/* Segmented Operation Type */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => handleTypeChange('IN')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                type === 'IN' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              รับเข้า (IN)
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('OUT')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                type === 'OUT' ? 'bg-white text-red-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpFromLine className="w-3.5 h-3.5" />
              เบิกจ่าย (OUT)
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('ADJUST')}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                type === 'ADJUST' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              ตรวจนับ (ADJUST)
            </button>
          </div>

          {/* Product Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">รายการสินค้า *</label>
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                const found = products.find((p) => p.id === e.target.value);
                if (type === 'ADJUST' && found) setAmount(String(found.quantity));
              }}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-blue-600"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.sku}] {p.name} (คงเหลือ {p.quantity} {p.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Quantity Preview Strip */}
          {selectedProduct && (
            <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <div>
                <p className="text-xs text-slate-500">สต็อกปัจจุบัน</p>
                <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  {selectedProduct.quantity.toLocaleString()}{' '}
                  <span className="text-xs font-sans font-normal text-slate-500">{selectedProduct.unit}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">สต็อกหลังทำรายการ</p>
                <p
                  className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${
                    previewNewQty < 0
                      ? 'text-red-700'
                      : previewNewQty <= selectedProduct.minStock
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {previewNewQty.toLocaleString()}{' '}
                  <span className="text-xs font-sans font-normal text-slate-500">{selectedProduct.unit}</span>
                </p>
              </div>
            </div>
          )}

          {/* Amount & Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {type === 'ADJUST' ? 'ยอดคงเหลือจริงที่นับได้ *' : 'จำนวนที่ทำรายการ *'}
              </label>
              <input
                type="number"
                required
                min={type === 'ADJUST' ? 0 : 1}
                max={SCHEMA_LIMITS.maxQuantity}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">เลขที่เอกสาร / ใบอ้างอิง</label>
              <input
                type="text"
                maxLength={SCHEMA_LIMITS.referenceNoMaxLength}
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="เช่น PO-2026-041"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Reason */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">สาเหตุ / หมายเหตุ *</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {PRESET_REASONS[type].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                    reason === preset
                      ? 'bg-blue-50 border-blue-200 text-blue-800 font-medium'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              maxLength={SCHEMA_LIMITS.reasonMaxLength}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting || !selectedProduct || previewNewQty < 0}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg whitespace-nowrap"
            >
              {submitting ? 'กำลังบันทึก...' : 'ยืนยันอัปเดตสต็อก'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
