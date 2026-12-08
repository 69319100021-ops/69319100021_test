import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { ArrowDownToLine, ArrowUpFromLine, Camera, CameraOff, Plus, ScanBarcode, Search, Upload, X } from 'lucide-react';
import { getStockHealth, Product, TransactionType } from '../types/inventory';

interface BarcodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  isAdmin: boolean;
  onOpenMovement: (product: Product, type: TransactionType) => void;
  onAddNewWithBarcode: (barcode: string) => void;
}

export function BarcodeModal({
  isOpen,
  onClose,
  products,
  isAdmin,
  onOpenMovement,
  onAddNewWithBarcode,
}: BarcodeModalProps) {
  const [manualCode, setManualCode] = useState('');
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // ignore cleanup errors if scanner already stopped
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      void stopCamera();
      setScannedCode(null);
      setManualCode('');
      setCameraError(null);
    } else {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
    return () => {
      void stopCamera();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const activeCode = (scannedCode || manualCode).trim();
  const matchedProduct = activeCode
    ? products.find(
        (p) =>
          p.barcode.toLowerCase() === activeCode.toLowerCase() ||
          p.sku.toLowerCase() === activeCode.toLowerCase(),
      )
    : undefined;

  const startCamera = async () => {
    setCameraError(null);
    try {
      await stopCamera();
      const html5QrCode = new Html5Qrcode('stockpulse-barcode-reader');
      scannerRef.current = html5QrCode;
      setCameraActive(true);
      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 260, height: 140 } },
        (decodedText) => {
          setScannedCode(decodedText.trim());
          setManualCode(decodedText.trim());
          void stopCamera();
        },
        () => {
          // ignore per-frame decode misses
        },
      );
    } catch (err) {
      setCameraActive(false);
      scannerRef.current = null;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('notallowed')) {
        setCameraError('ไม่ได้รับอนุญาตให้เข้าถึงกล้อง กรุณาอนุญาตการใช้กล้องในเบราว์เซอร์ หรือสแกนจากไฟล์ภาพ / พิมพ์รหัสด้านล่าง');
      } else {
        setCameraError('ไม่พบกล้องหรืออุปกรณ์ไม่รองรับการเปิดกล้องในขณะนี้ สามารถอัปโหลดภาพบาร์โค้ดหรือใช้เครื่องสแกน USB ได้ทันที');
      }
    }
  };

  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError(null);
    try {
      await stopCamera();
      const fileScanner = new Html5Qrcode('stockpulse-file-reader');
      const result = await fileScanner.scanFile(file, true);
      fileScanner.clear();
      setScannedCode(result.trim());
      setManualCode(result.trim());
    } catch {
      setCameraError('ไม่สามารถอ่าน Barcode หรือ QR Code จากรูปภาพนี้ได้ กรุณาลองภาพที่คมชัดขึ้นหรือกรอกรหัสโดยตรง');
    } finally {
      e.target.value = '';
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    setScannedCode(manualCode.trim());
  };

  const health = matchedProduct ? getStockHealth(matchedProduct) : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <ScanBarcode className="w-5 h-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">สแกน Barcode / QR Code ค้นหาสินค้า</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Manual / USB Scanner Input */}
          <form onSubmit={handleManualSubmit} className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">
              ยิงรหัสด้วยเครื่องสแกน USB หรือพิมพ์รหัส Barcode / SKU
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={inputRef}
                  type="text"
                  value={manualCode}
                  onChange={(e) => {
                    setManualCode(e.target.value);
                    setScannedCode(e.target.value.trim() || null);
                  }}
                  placeholder="เช่น 8850123450011 หรือ DRK-001"
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
              >
                ค้นหา
              </button>
            </div>
          </form>

          {/* Camera & Image File Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {!cameraActive ? (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
              >
                <Camera className="w-4 h-4 text-blue-700" />
                เปิดกล้องสแกน
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void stopCamera()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg whitespace-nowrap"
              >
                <CameraOff className="w-4 h-4" />
                ปิดกล้อง
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-slate-500" />
              สแกนจากรูปภาพ
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileScan}
              className="hidden"
            />
          </div>

          {/* Camera Viewport */}
          <div
            id="stockpulse-barcode-reader"
            className={`${cameraActive ? 'block' : 'hidden'} w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-900`}
          />
          <div id="stockpulse-file-reader" className="hidden" />

          {cameraError && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed">
              {cameraError}
            </div>
          )}

          {/* Scan Result */}
          {activeCode && (
            <div className="border-t border-slate-200 pt-5">
              {matchedProduct ? (
                <div className="border border-slate-200 rounded-xl p-4 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 font-mono">
                        {matchedProduct.sku} · {matchedProduct.barcode}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 mt-1">{matchedProduct.name}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {matchedProduct.category} · ชั้นวาง {matchedProduct.location}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-500">คงเหลือ</p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                        {matchedProduct.quantity.toLocaleString()}{' '}
                        <span className="text-xs font-sans font-normal text-slate-500">{matchedProduct.unit}</span>
                      </p>
                      <p
                        className={`text-xs font-semibold mt-0.5 ${
                          health === 'out'
                            ? 'text-red-700'
                            : health === 'low'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {health === 'out' ? 'สินค้าหมด' : health === 'low' ? 'ใกล้หมดสต็อก' : 'สต็อกปกติ'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMovement(matchedProduct, 'IN');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
                    >
                      <ArrowDownToLine className="w-4 h-4" />
                      รับเข้าสินค้า (+IN)
                    </button>
                    <button
                      type="button"
                      disabled={matchedProduct.quantity <= 0}
                      onClick={() => {
                        onClose();
                        onOpenMovement(matchedProduct, 'OUT');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 rounded-lg whitespace-nowrap"
                    >
                      <ArrowUpFromLine className="w-4 h-4" />
                      เบิกจ่ายสินค้า (-OUT)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">ไม่พบสินค้ารหัส "{activeCode}"</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      ตรวจสอบรหัสบาร์โค้ดอีกครั้ง หรือเพิ่มเป็นรายการสินค้าใหม่ในคลัง
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        const code = activeCode;
                        onClose();
                        onAddNewWithBarcode(code);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      เพิ่มสินค้าใหม่ด้วยรหัสนี้
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
