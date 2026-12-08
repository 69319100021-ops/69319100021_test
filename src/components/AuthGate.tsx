import { useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowRight, CheckCircle2, Clock, LogOut, PackageCheck, ScanBarcode, ShieldCheck, Store as StoreIcon } from 'lucide-react';
import { Store, StoreMember } from '../types/inventory';

interface AuthScreenProps {
  onSignIn: () => Promise<void>;
  onSignInRedirect: () => Promise<void>;
  signingIn: boolean;
  authError: string | null;
  authErrorCode: string | null;
}

export function AuthScreen({
  onSignIn,
  onSignInRedirect,
  signingIn,
  authError,
  authErrorCode,
}: AuthScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center">
      <div className="max-w-6xl w-full mx-auto px-6 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-8">
                <div className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center">
                  <PackageCheck className="w-5 h-5" />
                </div>
                <span className="text-xl font-bold tracking-tight text-slate-900 font-display">
                  StockPulse
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight mb-4 text-balance">
                ระบบจัดการสต็อกและคลังสินค้าแบบ Real-time
              </h1>
              <p className="text-base text-slate-600 leading-relaxed mb-8">
                เปลี่ยนจากการจดสมุดและตารางคำนวณที่คลาดเคลื่อน มาเป็นฐานข้อมูลคลังสินค้า Firebase ที่พนักงานทุกคนเห็นยอดคงเหลือตรงกันทันที
              </p>

              <div className="space-y-4 mb-10 border-t border-slate-100 pt-6">
                <div className="flex items-start gap-3">
                  <ScanBarcode className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">สแกน Barcode / QR Code ค้นหาและตัดสต็อกทันที</p>
                    <p className="text-xs text-slate-500 mt-0.5">รองรับทั้งกล้องมือถือ ภาพถ่าย และเครื่องยิงบาร์โค้ด USB</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">บันทึกประวัติรับเข้า-เบิกจ่ายครบทุกขั้นตอน</p>
                    <p className="text-xs text-slate-500 mt-0.5">ตรวจสอบย้อนหลังได้ตลอด พร้อมระบุชื่อผู้ทำรายการและเลขที่เอกสาร</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">แจ้งเตือนสินค้าใกล้หมดและคำนวณยอดสั่งซื้อล่วงหน้า</p>
                    <p className="text-xs text-slate-500 mt-0.5">ป้องกันปัญหาสินค้าขาดสต็อกและวางแผนเติมสินค้าได้ทันเวลา</p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              {authError && (
                <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 space-y-2">
                  <p className="leading-relaxed font-medium">{authError}</p>
                  {authErrorCode && (
                    <p className="font-mono text-[11px] text-red-700">รหัสข้อผิดพลาด: {authErrorCode}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {isInIframe && (
                      <a
                        href={typeof window !== 'undefined' ? window.location.href : '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                      >
                        เปิดแอปในแท็บใหม่เพื่อเข้าสู่ระบบ
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {!isInIframe && (
                      <button
                        type="button"
                        onClick={onSignInRedirect}
                        disabled={signingIn}
                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                      >
                        ลองเข้าสู่ระบบแบบเปลี่ยนหน้า (Redirect)
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={signingIn}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>{signingIn ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบด้วยบัญชี Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-3">
                ยืนยันตัวตนผ่าน Firebase Authentication เพื่อความปลอดภัยและบันทึกชื่อผู้ทำรายการจริง
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 bg-slate-100 relative min-h-[280px] lg:min-h-[540px]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/retail_warehouse_hero_1796695779408.jpg"
                alt="คลังสินค้าร้านค้าปลีกและการสแกนบาร์โค้ด"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-slate-500 bg-slate-100">
                <PackageCheck className="w-12 h-12 text-slate-400 mb-3" />
                <p className="text-sm font-medium text-slate-700">StockPulse Retail Inventory</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface WorkspaceGateProps {
  user: User;
  mainStoreExists: boolean;
  member: StoreMember | null;
  ownedStores: Store[];
  onRequestJoinMain: () => Promise<void>;
  onCreateStore: (name: string) => Promise<void>;
  onSelectStore: (storeId: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  busy: boolean;
}

export function WorkspaceGate({
  user,
  mainStoreExists,
  member,
  ownedStores,
  onRequestJoinMain,
  onCreateStore,
  onSelectStore,
  onSignOut,
  busy,
}: WorkspaceGateProps) {
  const [newStoreName, setNewStoreName] = useState('คลังสินค้าร้านค้าของฉัน');

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-2xl p-8">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">เลือกคลังสินค้าที่ต้องการใช้งาน</h2>
            <p className="text-xs text-slate-500 mt-1">
              เข้าสู่ระบบในชื่อ {user.displayName || user.email} · {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            ออกจากระบบ
          </button>
        </div>

        {member?.status === 'pending' && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">ส่งคำขอเข้าร่วมคลังสินค้าหลักแล้ว</p>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                กรุณารอผู้จัดการร้านอนุมัติสิทธิ์พนักงานในหน้า "พนักงานและสิทธิ์" หน้าจอนี้จะปลดล็อกให้อัตโนมัติทันทีที่ได้รับการอนุมัติ
              </p>
            </div>
          </div>
        )}

        {member?.status === 'disabled' && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-sm font-semibold text-red-900">บัญชีของท่านถูกระงับสิทธิ์ในคลังสินค้าหลัก</p>
            <p className="text-xs text-red-700 mt-1">กรุณาติดต่อผู้ดูแลร้านค้า หรือสร้างคลังสินค้าส่วนตัวด้านล่าง</p>
          </div>
        )}

        {ownedStores.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">คลังสินค้าของท่าน</h3>
            <div className="space-y-2">
              {ownedStores.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={busy}
                  onClick={() => onSelectStore(st.id)}
                  className="w-full flex items-center justify-between p-4 border border-slate-200 hover:border-blue-600 rounded-xl text-left transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <StoreIcon className="w-5 h-5 text-blue-700 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{st.name}</p>
                      <p className="text-xs font-mono text-slate-500">{st.id}</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-blue-700 whitespace-nowrap">เปิดใช้งาน</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mainStoreExists && !member && (
            <div className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">เข้าร่วมคลังสินค้าหลัก</h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  ส่งคำขอเข้าใช้งานคลังสินค้าสาขาหลักร่วมกับทีมงาน (ผู้จัดการร้านสามารถกดอนุมัติได้ทันที)
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onRequestJoinMain}
                className="w-full px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                ขอเข้าร่วมสาขาหลัก
              </button>
            </div>
          )}

          <div className={`border border-slate-200 rounded-xl p-5 flex flex-col justify-between ${!mainStoreExists || member ? 'md:col-span-2' : ''}`}>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-1">สร้างคลังสินค้าร้านค้าใหม่</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">
                เปิดพื้นที่คลังสินค้าใหม่ที่ท่านเป็นเจ้าของร้าน สามารถเพิ่มสินค้า สแกนบาร์โค้ด และรับเข้า-เบิกจ่ายได้ทันที
              </p>
              <input
                type="text"
                value={newStoreName}
                onChange={(e) => setNewStoreName(e.target.value)}
                maxLength={120}
                placeholder="ชื่อร้านค้าหรือสาขา"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 mb-3"
              />
            </div>
            <button
              type="button"
              disabled={busy || !newStoreName.trim()}
              onClick={() => onCreateStore(newStoreName)}
              className="w-full px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              สร้างและเข้าสู่คลังสินค้า
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
