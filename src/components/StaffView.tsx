import { useState } from 'react';
import { CheckCircle2, Clock, Shield, UserCheck, Users, XCircle } from 'lucide-react';
import { MemberRole, MemberStatus, Store, StoreMember } from '../types/inventory';

interface StaffViewProps {
  store: Store;
  members: StoreMember[];
  currentUserId: string;
  isAdmin: boolean;
  onUpdateMember: (
    memberId: string,
    role: MemberRole,
    status: MemberStatus,
    displayName: string,
  ) => Promise<void>;
}

export function StaffView({
  store,
  members,
  currentUserId,
  isAdmin,
  onUpdateMember,
}: StaffViewProps) {
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handleAction = async (
    member: StoreMember,
    role: MemberRole,
    status: MemberStatus,
  ) => {
    setUpdatingId(member.uid);
    try {
      await onUpdateMember(member.uid, role, status, member.displayName);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">ข้อมูลคลังสินค้าและการทำงานร่วมกันแบบ Real-time</h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              พนักงานที่ได้รับสิทธิ์สามารถเปิดใช้งานพร้อมกันหลายอุปกรณ์ ข้อมูลสต็อกและการรับเข้า-เบิกจ่ายจะซิงค์ทันทีผ่าน Firebase Firestore
            </p>
          </div>
          <Users className="w-6 h-6 text-blue-700 shrink-0" />
        </div>
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-6 text-xs">
          <div>
            <span className="text-slate-500">ชื่อคลังสินค้า: </span>
            <span className="font-semibold text-slate-900">{store.name}</span>
          </div>
          <div>
            <span className="text-slate-500">รหัสคลังสินค้า: </span>
            <span className="font-mono font-semibold text-slate-900">{store.id}</span>
          </div>
          <div>
            <span className="text-slate-500">จำนวนพนักงานในระบบ: </span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">{members.length}</span>
          </div>
        </div>
      </div>

      {!isAdmin ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2.5 mb-2">
            <Shield className="w-5 h-5 text-blue-700" />
            <h3 className="text-sm font-bold text-slate-900">สิทธิ์การใช้งานของท่าน: พนักงานคลัง (Staff)</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            ท่านสามารถตรวจสอบยอดคงเหลือ สแกน Barcode/QR Code บันทึกรับเข้าสินค้า เบิกจ่ายสินค้า และตรวจนับปรับยอดได้แบบ Real-time (การเพิ่ม/ลบรายการสินค้าและการจัดการพนักงานสงวนสิทธิ์ไว้สำหรับผู้จัดการร้าน)
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">รายชื่อผู้ใช้งานและคำขอเข้าร่วมคลังสินค้า</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {members.map((m) => {
              const isSelf = m.uid === currentUserId;
              const isOwner = m.role === 'owner';
              return (
                <div
                  key={m.uid}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{m.displayName}</p>
                      {isSelf && <span className="text-xs text-blue-700 font-medium">(บัญชีของคุณ)</span>}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 font-mono">
                      UID: {m.uid.slice(0, 12)}… · บทบาท:{' '}
                      {m.role === 'owner' ? 'เจ้าของร้าน' : m.role === 'admin' ? 'ผู้จัดการคลัง' : 'พนักงานคลัง'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {m.status === 'active' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 mr-2">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        ใช้งานอยู่
                      </span>
                    ) : m.status === 'pending' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 mr-2">
                        <Clock className="w-3.5 h-3.5" />
                        รออนุมัติ
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 mr-2">
                        <XCircle className="w-3.5 h-3.5" />
                        ระงับสิทธิ์
                      </span>
                    )}

                    {!isSelf && !isOwner && (
                      <>
                        {m.status !== 'active' && (
                          <button
                            type="button"
                            disabled={updatingId === m.uid}
                            onClick={() => handleAction(m, 'staff', 'active')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            อนุมัติเข้าใช้งาน
                          </button>
                        )}

                        {m.status === 'active' && (
                          <>
                            <select
                              value={m.role}
                              disabled={updatingId === m.uid}
                              onChange={(e) => handleAction(m, e.target.value as MemberRole, m.status)}
                              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
                            >
                              <option value="staff">พนักงานคลัง</option>
                              <option value="admin">ผู้จัดการคลัง</option>
                            </select>
                            <button
                              type="button"
                              disabled={updatingId === m.uid}
                              onClick={() => handleAction(m, m.role, 'disabled')}
                              className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-lg whitespace-nowrap"
                            >
                              ระงับสิทธิ์
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
