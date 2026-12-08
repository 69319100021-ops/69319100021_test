import { useEffect, useMemo, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { collection, doc, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowDownUp,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PackageCheck,
  Plus,
  ScanBarcode,
  Users,
  X,
} from 'lucide-react';
import { AuthScreen, WorkspaceGate } from './components/AuthGate';
import { BarcodeLabelModal } from './components/BarcodeLabelModal';
import { BarcodeModal } from './components/BarcodeModal';
import { DashboardOverview } from './components/DashboardOverview';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InventoryTableView } from './components/InventoryTableView';
import { LowStockView } from './components/LowStockView';
import { ProductFormModal } from './components/ProductFormModal';
import { StaffView } from './components/StaffView';
import { StockMovementModal } from './components/StockMovementModal';
import { TransactionsView } from './components/TransactionsView';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import {
  bootstrapWorkspace,
  createPersonalStore,
  createProductWithOptionalStock,
  isUserBootstrappedAdmin,
  recordStockMovement,
  removeProduct,
  requestJoinMainStore,
  seedSampleRetailProducts,
  updateMemberRoleStatus,
  updateProductDetails,
} from './services/inventoryService';
import {
  getStockHealth,
  MAIN_STORE_ID,
  MemberRole,
  MemberStatus,
  Product,
  ProductFormInput,
  StockTransaction,
  Store,
  StoreMember,
  TransactionType,
} from './types/inventory';

type NavTab = 'dashboard' | 'inventory' | 'low-stock' | 'transactions' | 'staff';

const TAB_LABELS: Record<NavTab, string> = {
  dashboard: 'ภาพรวมคลังสินค้า',
  inventory: 'รายการสินค้าทั้งหมด',
  'low-stock': 'แจ้งเตือนสินค้าใกล้หมด',
  transactions: 'ประวัติรับเข้า-เบิกจ่าย',
  staff: 'พนักงานและสิทธิ์',
};

function InventoryApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [store, setStore] = useState<Store | null>(null);
  const [member, setMember] = useState<StoreMember | null>(null);
  const [ownedStores, setOwnedStores] = useState<Store[]>([]);
  const [mainStoreExists, setMainStoreExists] = useState(false);
  const [workspaceBusy, setWorkspaceBusy] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [members, setMembers] = useState<StoreMember[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Modals
  const [scannerOpen, setScannerOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prefillBarcode, setPrefillBarcode] = useState<string | undefined>(undefined);
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [movementTargetProduct, setMovementTargetProduct] = useState<Product | null>(null);
  const [movementInitialType, setMovementInitialType] = useState<TransactionType>('IN');
  const [labelProduct, setLabelProduct] = useState<Product | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const mapFirebaseAuthError = (err: unknown): { message: string; code: string | null } => {
    const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : null;
    const rawMsg = err instanceof Error ? err.message : String(err);
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || rawMsg.includes('popup-closed')) {
      return {
        code,
        message: 'หน้าต่างเข้าสู่ระบบถูกปิดก่อนเสร็จสิ้น กรุณากดปุ่มเข้าสู่ระบบใหม่อีกครั้ง',
      };
    }
    if (code === 'auth/popup-blocked') {
      return {
        code,
        message: 'เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาตป๊อปอัปสำหรับเว็บนี้ หรือเปิดแอปในแท็บใหม่เพื่อเข้าสู่ระบบ',
      };
    }
    if (code === 'auth/unauthorized-domain') {
      return {
        code,
        message: `โดเมน "${hostname}" ยังไม่ได้รับอนุญาตใน Firebase Authentication (กรุณาเพิ่มใน Firebase Console > Authentication > Settings > Authorized domains)`,
      };
    }
    if (code === 'auth/operation-not-allowed') {
      return {
        code,
        message: 'ยังไม่ได้เปิดใช้งาน Google Sign-In ใน Firebase Console (Authentication > Sign-in method > Google)',
      };
    }
    if (code === 'auth/web-storage-unsupported') {
      return {
        code,
        message: 'เบราว์เซอร์ปิดกั้นการจัดเก็บข้อมูล (Cookies/Storage) ในกรอบหน้าต่างนี้ กรุณาเปิดแอปในแท็บใหม่',
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        code,
        message: 'ไม่สามารถเชื่อมต่ออินเทอร์เน็ตหรือเซิร์ฟเวอร์ Google ได้ กรุณาลองใหม่อีกครั้ง',
      };
    }
    return {
      code,
      message: `ไม่สามารถเข้าสู่ระบบด้วย Google ได้ (${rawMsg})`,
    };
  };

  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      console.error('Google Redirect Sign-In error:', err);
      const mapped = mapFirebaseAuthError(err);
      setAuthError(mapped.message);
      setAuthErrorCode(mapped.code);
    });
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadWorkspace = async (firebaseUser: User, preferredStoreId?: string) => {
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      const res = await bootstrapWorkspace(firebaseUser, preferredStoreId);
      setStore(res.store);
      setMember(res.member);
      setOwnedStores(res.ownedStores);
      setMainStoreExists(res.mainStoreExists);
    } catch (err) {
      console.error('Workspace bootstrap error:', err);
      setWorkspaceError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลคลังสินค้าได้');
    } finally {
      setWorkspaceLoading(false);
    }
  };

  useEffect(() => {
    if (!authReady || !user) {
      setStore(null);
      setMember(null);
      setProducts([]);
      setTransactions([]);
      setMembers([]);
      return;
    }
    void loadWorkspace(user);
  }, [authReady, user]);

  // Listen to own membership status on main-store while pending approval
  useEffect(() => {
    if (!authReady || !user || !mainStoreExists) return;
    if (member?.status === 'active') return;
    if (isUserBootstrappedAdmin(user)) return;

    const myMemberRef = doc(db, 'stores', MAIN_STORE_ID, 'members', user.uid);
    const unsub = onSnapshot(
      myMemberRef,
      (snap) => {
        if (snap.exists()) {
          const updatedMember = snap.data() as StoreMember;
          setMember(updatedMember);
          if (updatedMember.status === 'active') {
            void loadWorkspace(user, MAIN_STORE_ID);
          }
        }
      },
      () => {
        // Ignore if user hasn't requested membership yet
      },
    );
    return unsub;
  }, [authReady, user, mainStoreExists, member?.status]);

  const activeStoreId = store?.id || null;
  const isBootstrappedAdmin = user ? isUserBootstrappedAdmin(user) : false;
  const hasActiveAccess = Boolean(
    activeStoreId &&
      user &&
      ((activeStoreId === MAIN_STORE_ID && isBootstrappedAdmin) ||
        store?.ownerId === user.uid ||
        member?.status === 'active'),
  );
  const isAdmin = Boolean(
    user &&
      hasActiveAccess &&
      ((activeStoreId === MAIN_STORE_ID && isBootstrappedAdmin) ||
        store?.ownerId === user.uid ||
        member?.role === 'owner' ||
        member?.role === 'admin'),
  );

  // Live Real-time Inventory & Transactions Listeners
  useEffect(() => {
    if (!authReady || !user || !activeStoreId || !hasActiveAccess) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    const productsPath = `stores/${activeStoreId}/products`;
    const productsQuery = query(
      collection(db, 'stores', activeStoreId, 'products'),
      where('storeId', '==', activeStoreId),
      limit(200),
    );
    const unsubProducts = onSnapshot(
      productsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as Product)
          .sort((a, b) => a.name.localeCompare(b.name, 'th'));
        setProducts(list);
        setDataLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, productsPath);
      },
    );

    const txPath = `stores/${activeStoreId}/transactions`;
    const txQuery = query(
      collection(db, 'stores', activeStoreId, 'transactions'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        setTransactions(snap.docs.map((d) => d.data() as StockTransaction));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, txPath);
      },
    );

    let unsubMembers: (() => void) | undefined;
    if (isAdmin) {
      const membersPath = `stores/${activeStoreId}/members`;
      const membersQuery = query(
        collection(db, 'stores', activeStoreId, 'members'),
        where('storeId', '==', activeStoreId),
        limit(50),
      );
      unsubMembers = onSnapshot(
        membersQuery,
        (snap) => {
          setMembers(snap.docs.map((d) => d.data() as StoreMember));
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, membersPath);
        },
      );
    }

    return () => {
      unsubProducts();
      unsubTx();
      unsubMembers?.();
    };
  }, [authReady, user, activeStoreId, hasActiveAccess, isAdmin]);

  const lowStockCount = useMemo(
    () => products.filter((p) => getStockHealth(p) !== 'normal').length,
    [products],
  );

  const pendingMemberCount = useMemo(
    () => members.filter((m) => m.status === 'pending').length,
    [members],
  );

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-In error:', err);
      const mapped = mapFirebaseAuthError(err);
      setAuthError(mapped.message);
      setAuthErrorCode(mapped.code);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignInRedirect = async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      console.error('Google Redirect error:', err);
      const mapped = mapFirebaseAuthError(err);
      setAuthError(mapped.message);
      setAuthErrorCode(mapped.code);
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600">กำลังเชื่อมต่อระบบ StockPulse...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onSignIn={handleSignIn}
        onSignInRedirect={handleSignInRedirect}
        signingIn={signingIn}
        authError={authError}
        authErrorCode={authErrorCode}
      />
    );
  }

  if (workspaceLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600">กำลังโหลดข้อมูลคลังสินค้า...</div>
      </div>
    );
  }

  if (workspaceError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">เชื่อมต่อข้อมูลคลังสินค้าไม่สำเร็จ</h2>
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 break-all">
            {workspaceError}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void loadWorkspace(user)}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
            >
              ลองเชื่อมต่อใหม่
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!hasActiveAccess || !store) {
    return (
      <WorkspaceGate
        user={user}
        mainStoreExists={mainStoreExists}
        member={member}
        ownedStores={ownedStores}
        busy={workspaceBusy}
        onRequestJoinMain={async () => {
          setWorkspaceBusy(true);
          try {
            await requestJoinMainStore(user);
            await loadWorkspace(user, MAIN_STORE_ID);
          } finally {
            setWorkspaceBusy(false);
          }
        }}
        onCreateStore={async (storeName) => {
          setWorkspaceBusy(true);
          try {
            const newId = await createPersonalStore(user, storeName);
            await loadWorkspace(user, newId);
          } finally {
            setWorkspaceBusy(false);
          }
        }}
        onSelectStore={async (storeId) => {
          setWorkspaceBusy(true);
          try {
            await loadWorkspace(user, storeId);
          } finally {
            setWorkspaceBusy(false);
          }
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  const userDisplayName = user.displayName || user.email?.split('@')[0] || 'พนักงาน';

  const handleProductSubmit = async (input: ProductFormInput) => {
    if (editingProduct) {
      await updateProductDetails(store.id, user.uid, editingProduct.id, input);
      showToast(`บันทึกการแก้ไข "${input.name}" แล้ว`);
    } else {
      await createProductWithOptionalStock(store.id, user.uid, userDisplayName, input);
      showToast(`เพิ่มสินค้า "${input.name}" เข้าคลังแล้ว`);
    }
  };

  const handleStockMovement = async (params: {
    productId: string;
    type: TransactionType;
    amount: number;
    reason: string;
    referenceNo: string;
  }) => {
    const res = await recordStockMovement(store.id, user.uid, userDisplayName, params);
    const label = params.type === 'IN' ? 'รับเข้า' : params.type === 'OUT' ? 'เบิกจ่าย' : 'ปรับยอด';
    showToast(`${label}เรียบร้อย · ยอดคงเหลือ ${res.previousQty} → ${res.newQty}`);
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      await seedSampleRetailProducts(store.id, user.uid, userDisplayName);
      showToast('โหลดรายการสินค้าตัวอย่าง 8 รายการเรียบร้อย');
    } finally {
      setSeeding(false);
    }
  };

  const navItems: { id: NavTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'dashboard', label: 'ภาพรวมคลังสินค้า', icon: LayoutDashboard },
    { id: 'inventory', label: 'รายการสินค้าทั้งหมด', icon: Package, count: products.length },
    { id: 'low-stock', label: 'แจ้งเตือนสินค้าใกล้หมด', icon: AlertTriangle, count: lowStockCount },
    { id: 'transactions', label: 'ประวัติรับเข้า-เบิกจ่าย', icon: History },
    { id: 'staff', label: 'พนักงานและสิทธิ์', icon: Users, count: isAdmin ? pendingMemberCount : undefined },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200">
          <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
            <PackageCheck className="w-4 h-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
            StockPulse
          </span>
        </div>

        <div className="px-4 py-3 border-b border-slate-100">
          <p className="text-xs text-slate-500">คลังสินค้าปัจจุบัน</p>
          <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">{store.name}</p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-500'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums ml-2 ${
                      item.id === 'low-stock' ? 'text-amber-700 font-bold' : 'text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{userDisplayName}</p>
            <p className="text-xs text-slate-500 truncate">
              {isAdmin ? 'ผู้จัดการคลังสินค้า' : 'พนักงานคลัง'} · {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
          >
            <LogOut className="w-3.5 h-3.5" />
            ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/45" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-full bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200">
              <span className="text-base font-bold text-slate-900 font-display">StockPulse</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-blue-50 text-blue-800 font-semibold' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="text-xs font-mono tabular-nums">{item.count}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                ออกจากระบบ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนู"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">คลังสินค้า</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-bold text-slate-900 truncate">{TAB_LABELS[activeTab]}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
            >
              <ScanBarcode className="w-4 h-4 text-blue-700" />
              <span className="hidden sm:inline">สแกน Barcode/QR</span>
              <span className="sm:hidden">สแกน</span>
            </button>

            {products.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setMovementTargetProduct(products[0]);
                  setMovementInitialType('IN');
                  setMovementModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0"
              >
                <ArrowDownUp className="w-4 h-4" />
                <span>รับเข้า / เบิกจ่าย</span>
              </button>
            ) : (
              isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setPrefillBarcode(undefined);
                    setProductModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>เพิ่มสินค้า</span>
                </button>
              )
            )}
          </div>
        </header>

        {/* Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardOverview
              products={products}
              transactions={transactions}
              loading={dataLoading}
              isAdmin={isAdmin}
              seeding={seeding}
              onSeedSamples={handleSeedSamples}
              onOpenScanner={() => setScannerOpen(true)}
              onOpenMovement={(product, type) => {
                setMovementTargetProduct(product);
                setMovementInitialType(type);
                setMovementModalOpen(true);
              }}
              onAddNewProduct={() => {
                setEditingProduct(null);
                setPrefillBarcode(undefined);
                setProductModalOpen(true);
              }}
              onNavigate={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryTableView
              products={products}
              loading={dataLoading}
              isAdmin={isAdmin}
              seeding={seeding}
              onSeedSamples={handleSeedSamples}
              onAddNew={() => {
                setEditingProduct(null);
                setPrefillBarcode(undefined);
                setProductModalOpen(true);
              }}
              onEdit={(product) => {
                setEditingProduct(product);
                setPrefillBarcode(undefined);
                setProductModalOpen(true);
              }}
              onDelete={async (product) => {
                await removeProduct(store.id, product.id);
                showToast(`ลบ "${product.name}" ออกจากคลังแล้ว`);
              }}
              onOpenMovement={(product, type) => {
                setMovementTargetProduct(product);
                setMovementInitialType(type);
                setMovementModalOpen(true);
              }}
              onOpenScanner={() => setScannerOpen(true)}
              onShowBarcodeLabel={(product) => setLabelProduct(product)}
            />
          )}

          {activeTab === 'low-stock' && (
            <LowStockView
              products={products}
              loading={dataLoading}
              onOpenMovement={(product, type) => {
                setMovementTargetProduct(product);
                setMovementInitialType(type);
                setMovementModalOpen(true);
              }}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsView transactions={transactions} loading={dataLoading} />
          )}

          {activeTab === 'staff' && (
            <StaffView
              store={store}
              members={members}
              currentUserId={user.uid}
              isAdmin={isAdmin}
              onUpdateMember={async (memberId: string, role: MemberRole, status: MemberStatus, displayName: string) => {
                await updateMemberRoleStatus(store.id, memberId, role, status, displayName);
                showToast('อัปเดตสิทธิ์พนักงานเรียบร้อย');
              }}
            />
          )}
        </main>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      <BarcodeModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        products={products}
        isAdmin={isAdmin}
        onOpenMovement={(product, type) => {
          setMovementTargetProduct(product);
          setMovementInitialType(type);
          setMovementModalOpen(true);
        }}
        onAddNewWithBarcode={(code) => {
          setEditingProduct(null);
          setPrefillBarcode(code);
          setProductModalOpen(true);
        }}
      />

      <ProductFormModal
        isOpen={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        editingProduct={editingProduct}
        initialBarcode={prefillBarcode}
        onSubmit={handleProductSubmit}
      />

      <StockMovementModal
        isOpen={movementModalOpen}
        onClose={() => setMovementModalOpen(false)}
        products={products}
        initialProduct={movementTargetProduct}
        initialType={movementInitialType}
        onSubmit={handleStockMovement}
      />

      <BarcodeLabelModal product={labelProduct} onClose={() => setLabelProduct(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <InventoryApp />
    </ErrorBoundary>
  );
}
