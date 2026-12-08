import { Printer, X } from 'lucide-react';
import { Product } from '../types/inventory';
import { buildCode39Bars } from '../utils/barcodeSvg';

interface BarcodeLabelModalProps {
  product: Product | null;
  onClose: () => void;
}

export function BarcodeLabelModal({ product, onClose }: BarcodeLabelModalProps) {
  if (!product) return null;

  const { bars, totalWidth, normalized } = buildCode39Bars(product.barcode);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">ฉลากบาร์โค้ดสินค้า</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div
            id="printable-barcode-label"
            className="border border-slate-200 rounded-xl p-5 bg-white text-center space-y-2"
          >
            <p className="text-sm font-bold text-slate-900 truncate">{product.name}</p>
            <p className="text-xs text-slate-500">
              SKU {product.sku} · ชั้นวาง {product.location} · ฿{product.sellPrice.toLocaleString()}
            </p>
            <div className="flex justify-center py-2 overflow-x-auto">
              <svg
                width={Math.min(340, totalWidth)}
                height={76}
                viewBox={`0 0 ${totalWidth} 76`}
                role="img"
                aria-label={`บาร์โค้ด ${normalized}`}
              >
                <rect x={0} y={0} width={totalWidth} height={76} fill="#ffffff" />
                {bars.map((bar, idx) => (
                  <rect key={idx} x={bar.x} y={6} width={bar.width} height={48} fill="#0f172a" />
                ))}
                <text
                  x={totalWidth / 2}
                  y={69}
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#0f172a"
                >
                  {product.barcode}
                </text>
              </svg>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              ปิด
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              พิมพ์ฉลากบาร์โค้ด
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
