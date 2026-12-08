import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { Product, ProductFormInput, sanitizeCode, SCHEMA_LIMITS } from '../types/inventory';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct: Product | null;
  initialBarcode?: string;
  onSubmit: (input: ProductFormInput) => Promise<void>;
}

const DEFAULT_CATEGORIES = [
  'เครื่องดื่ม',
  'อาหารแห้ง',
  'นมและผลิตภัณฑ์นม',
  'ของใช้ในบ้าน',
  'เครื่องเขียน',
  'อุปกรณ์ไฟฟ้า',
  'สินค้าทั่วไป',
];

export function ProductFormModal({
  isOpen,
  onClose,
  editingProduct,
  initialBarcode,
  onSubmit,
}: ProductFormModalProps) {
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('สินค้าทั่วไป');
  const [unit, setUnit] = useState('ชิ้น');
  const [location, setLocation] = useState('โซน A1-01');
  const [quantity, setQuantity] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [targetStock, setTargetStock] = useState('20');
  const [costPrice, setCostPrice] = useState('0');
  const [sellPrice, setSellPrice] = useState('0');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingProduct) {
      setSku(editingProduct.sku);
      setBarcode(editingProduct.barcode);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setUnit(editingProduct.unit);
      setLocation(editingProduct.location);
      setQuantity(String(editingProduct.quantity));
      setMinStock(String(editingProduct.minStock));
      setTargetStock(String(editingProduct.targetStock));
      setCostPrice(String(editingProduct.costPrice));
      setSellPrice(String(editingProduct.sellPrice));
      setNote(editingProduct.note);
    } else {
      const randSuffix = Math.floor(100000 + Math.random() * 900000);
      setSku(`SKU-${randSuffix}`);
      setBarcode(initialBarcode || `885012${randSuffix}`);
      setName('');
      setCategory('สินค้าทั่วไป');
      setUnit('ชิ้น');
      setLocation('โซน A1-01');
      setQuantity('0');
      setMinStock('5');
      setTargetStock('20');
      setCostPrice('0');
      setSellPrice('0');
      setNote('');
    }
  }, [isOpen, editingProduct, initialBarcode]);

  if (!isOpen) return null;

  const generateBarcode = () => {
    const rand = Math.floor(1000000 + Math.random() * 9000000);
    setBarcode(`885012${rand}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanSku = sanitizeCode(sku, SCHEMA_LIMITS.skuMaxLength);
    const cleanBarcode = sanitizeCode(barcode, SCHEMA_LIMITS.barcodeMaxLength);
    const cleanName = name.trim().slice(0, SCHEMA_LIMITS.productNameMaxLength);

    if (!cleanName) {
      setError('กรุณาระบุชื่อสินค้า');
      return;
    }
    if (!cleanSku || !SCHEMA_LIMITS.skuPattern.test(cleanSku)) {
      setError('รหัส SKU ต้องประกอบด้วยตัวอักษรภาษาอังกฤษ ตัวเลข หรือ - _ . เท่านั้น');
      return;
    }
    if (!cleanBarcode || !SCHEMA_LIMITS.barcodePattern.test(cleanBarcode)) {
      setError('รหัส Barcode ต้องประกอบด้วยตัวอักษรภาษาอังกฤษ ตัวเลข หรือ - _ . เท่านั้น');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        sku: cleanSku,
        barcode: cleanBarcode,
        name: cleanName,
        category: category.trim() || 'สินค้าทั่วไป',
        unit: unit.trim() || 'ชิ้น',
        location: location.trim() || 'โซนหลัก',
        quantity: Math.max(0, Math.round(Number(quantity) || 0)),
        minStock: Math.max(0, Math.round(Number(minStock) || 0)),
        targetStock: Math.max(0, Math.round(Number(targetStock) || 0)),
        costPrice: Math.max(0, Number(costPrice) || 0),
        sellPrice: Math.max(0, Number(sellPrice) || 0),
        note: note.trim().slice(0, SCHEMA_LIMITS.noteMaxLength),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลสินค้าได้');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            {editingProduct ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มรายการสินค้าใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อสินค้า *</label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.productNameMaxLength}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น น้ำดื่มคริสตัล 600 มล. (แพ็ค 12 ขวด)"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">รหัสสินค้า (SKU) *</label>
              <input
                type="text"
                required
                maxLength={SCHEMA_LIMITS.skuMaxLength}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="เช่น DRK-001"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">รหัส Barcode / QR *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.barcodeMaxLength}
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="8850123450011"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={generateBarcode}
                  title="สุ่มรหัสบาร์โค้ด"
                  className="px-2.5 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">หมวดหมู่</label>
              <input
                type="text"
                list="stockpulse-categories"
                maxLength={SCHEMA_LIMITS.categoryMaxLength}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
              <datalist id="stockpulse-categories">
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">หน่วยนับ</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.unitMaxLength}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="ชิ้น / แพ็ค / กล่อง"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">ชั้นวาง / โซน</label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.locationMaxLength}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="A1-01"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            {!editingProduct && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">จำนวนสต็อกเริ่มต้น</label>
                <input
                  type="number"
                  min={0}
                  max={SCHEMA_LIMITS.maxQuantity}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">จุดแจ้งเตือนใกล้หมด (Min Stock)</label>
              <input
                type="number"
                min={0}
                max={SCHEMA_LIMITS.maxQuantity}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ระดับสต็อกเป้าหมาย (Target Stock)</label>
              <input
                type="number"
                min={0}
                max={SCHEMA_LIMITS.maxQuantity}
                value={targetStock}
                onChange={(e) => setTargetStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ราคาทุนต่อหน่วย (บาท)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                max={SCHEMA_LIMITS.maxPrice}
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ราคาขายต่อหน่วย (บาท)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                max={SCHEMA_LIMITS.maxPrice}
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">หมายเหตุเพิ่มเติม</label>
              <textarea
                rows={2}
                maxLength={SCHEMA_LIMITS.noteMaxLength}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="ข้อมูลซัพพลายเออร์ หรือคำแนะนำการจัดเก็บ"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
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
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg whitespace-nowrap"
            >
              {saving ? 'กำลังบันทึก...' : editingProduct ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้าเข้าคลัง'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
