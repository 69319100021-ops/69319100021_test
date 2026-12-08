import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  clampStr,
  MAIN_STORE_ID,
  MemberRole,
  MemberStatus,
  Product,
  ProductFormInput,
  sanitizeCode,
  SCHEMA_LIMITS,
  Store,
  StoreMember,
  TransactionType,
} from '../types/inventory';

export interface WorkspaceBootstrapResult {
  store: Store | null;
  member: StoreMember | null;
  ownedStores: Store[];
  mainStoreExists: boolean;
  isBootstrappedAdmin: boolean;
}

export function isUserBootstrappedAdmin(user: User): boolean {
  return Boolean(user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL);
}

export async function bootstrapWorkspace(
  user: User,
  requestedStoreId?: string,
): Promise<WorkspaceBootstrapResult> {
  const uid = user.uid;
  const email = clampStr(user.email || '', SCHEMA_LIMITS.emailMaxLength);
  const displayName = clampStr(
    user.displayName || email.split('@')[0] || 'พนักงาน',
    SCHEMA_LIMITS.displayNameMaxLength,
  );
  const bootstrappedAdmin = isUserBootstrappedAdmin(user);

  const userRef = doc(db, 'users', uid);
  let defaultStoreId = requestedStoreId || MAIN_STORE_ID;

  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      await setDoc(userRef, {
        uid,
        email,
        displayName,
        defaultStoreId,
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = userSnap.data();
      if (!requestedStoreId && typeof existingData.defaultStoreId === 'string') {
        defaultStoreId = existingData.defaultStoreId;
      } else if (requestedStoreId && existingData.defaultStoreId !== requestedStoreId) {
        await updateDoc(userRef, {
          uid,
          email,
          displayName,
          defaultStoreId: requestedStoreId,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  // Ensure main-store exists when bootstrapped admin enters
  const mainStoreRef = doc(db, 'stores', MAIN_STORE_ID);
  let mainStoreExists = false;
  try {
    const mainSnap = await getDoc(mainStoreRef);
    mainStoreExists = mainSnap.exists();
    if (!mainStoreExists && bootstrappedAdmin) {
      const batch = writeBatch(db);
      batch.set(mainStoreRef, {
        id: MAIN_STORE_ID,
        name: 'ร้านค้าปลีกสาขาหลัก (Main Store)',
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'stores', MAIN_STORE_ID, 'members', uid), {
        uid,
        storeId: MAIN_STORE_ID,
        displayName,
        role: 'owner',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      mainStoreExists = true;
    } else if (mainStoreExists && bootstrappedAdmin) {
      const adminMemberRef = doc(db, 'stores', MAIN_STORE_ID, 'members', uid);
      const adminMemberSnap = await getDoc(adminMemberRef);
      if (!adminMemberSnap.exists()) {
        await setDoc(adminMemberRef, {
          uid,
          storeId: MAIN_STORE_ID,
          displayName,
          role: 'owner',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${MAIN_STORE_ID}`);
  }

  // Load owned stores
  let ownedStores: Store[] = [];
  try {
    const ownedQuery = query(
      collection(db, 'stores'),
      where('ownerId', '==', uid),
      limit(10),
    );
    const ownedSnap = await getDocs(ownedQuery);
    ownedStores = ownedSnap.docs.map((d) => d.data() as Store);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'stores');
  }

  // Load active target store and membership
  const targetStoreRef = doc(db, 'stores', defaultStoreId);
  let store: Store | null = null;
  let member: StoreMember | null = null;

  try {
    const storeSnap = await getDoc(targetStoreRef);
    if (storeSnap.exists()) {
      store = storeSnap.data() as Store;
      const memberSnap = await getDoc(doc(db, 'stores', defaultStoreId, 'members', uid));
      if (memberSnap.exists()) {
        member = memberSnap.data() as StoreMember;
      }
    }
  } catch (error) {
    // Non-member reading private personal store falls back cleanly
    if (defaultStoreId !== MAIN_STORE_ID) {
      defaultStoreId = MAIN_STORE_ID;
    } else {
      handleFirestoreError(error, OperationType.GET, `stores/${defaultStoreId}`);
    }
  }

  return {
    store,
    member,
    ownedStores,
    mainStoreExists,
    isBootstrappedAdmin: bootstrappedAdmin,
  };
}

export async function requestJoinMainStore(user: User): Promise<void> {
  const uid = user.uid;
  const displayName = clampStr(
    user.displayName || user.email?.split('@')[0] || 'พนักงาน',
    SCHEMA_LIMITS.displayNameMaxLength,
  );
  const path = `stores/${MAIN_STORE_ID}/members/${uid}`;
  try {
    await setDoc(doc(db, 'stores', MAIN_STORE_ID, 'members', uid), {
      uid,
      storeId: MAIN_STORE_ID,
      displayName,
      role: 'staff',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createPersonalStore(user: User, storeName: string): Promise<string> {
  const uid = user.uid;
  const safeName = clampStr(storeName || 'คลังสินค้าร้านค้าของฉัน', SCHEMA_LIMITS.storeNameMaxLength);
  const displayName = clampStr(
    user.displayName || user.email?.split('@')[0] || 'เจ้าของร้าน',
    SCHEMA_LIMITS.displayNameMaxLength,
  );
  const storeId = `store-${uid.slice(0, 12)}-${Date.now().toString(36)}`;
  const batch = writeBatch(db);

  batch.set(doc(db, 'stores', storeId), {
    id: storeId,
    name: safeName,
    ownerId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'stores', storeId, 'members', uid), {
    uid,
    storeId,
    displayName,
    role: 'owner',
    status: 'active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    uid,
    email: clampStr(user.email || '', SCHEMA_LIMITS.emailMaxLength),
    displayName,
    defaultStoreId: storeId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return storeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}`);
  }
}

export async function createProductWithOptionalStock(
  storeId: string,
  userId: string,
  userName: string,
  input: ProductFormInput,
): Promise<string> {
  const productRef = doc(collection(db, 'stores', storeId, 'products'));
  const productId = productRef.id;

  const sku = sanitizeCode(input.sku || `SKU-${Date.now().toString(36).toUpperCase()}`, SCHEMA_LIMITS.skuMaxLength);
  const barcode = sanitizeCode(input.barcode || sku, SCHEMA_LIMITS.barcodeMaxLength);
  const name = clampStr(input.name, SCHEMA_LIMITS.productNameMaxLength);
  const category = clampStr(input.category || 'สินค้าทั่วไป', SCHEMA_LIMITS.categoryMaxLength);
  const unit = clampStr(input.unit || 'ชิ้น', SCHEMA_LIMITS.unitMaxLength);
  const location = clampStr(input.location || 'โซนหลัก', SCHEMA_LIMITS.locationMaxLength);
  const quantity = Math.max(0, Math.min(SCHEMA_LIMITS.maxQuantity, Math.round(Number(input.quantity) || 0)));
  const minStock = Math.max(0, Math.min(SCHEMA_LIMITS.maxQuantity, Math.round(Number(input.minStock) || 0)));
  const targetStock = Math.max(
    minStock,
    Math.min(SCHEMA_LIMITS.maxQuantity, Math.round(Number(input.targetStock) || minStock * 2)),
  );
  const costPrice = Math.max(0, Math.min(SCHEMA_LIMITS.maxPrice, Number(input.costPrice) || 0));
  const sellPrice = Math.max(0, Math.min(SCHEMA_LIMITS.maxPrice, Number(input.sellPrice) || 0));
  const note = clampStr(input.note || '', SCHEMA_LIMITS.noteMaxLength);

  if (!name || !sku || !barcode) {
    throw new Error('กรุณากรอกชื่อสินค้า รหัส SKU และ Barcode ให้ถูกต้อง');
  }

  const batch = writeBatch(db);
  batch.set(productRef, {
    id: productId,
    storeId,
    sku,
    barcode,
    name,
    category,
    unit,
    location,
    quantity,
    minStock,
    targetStock,
    costPrice,
    sellPrice,
    note,
    createdBy: userId,
    updatedBy: userId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (quantity > 0) {
    const txRef = doc(collection(db, 'stores', storeId, 'transactions'));
    batch.set(txRef, {
      id: txRef.id,
      storeId,
      productId,
      productName: name,
      barcode,
      sku,
      type: 'IN',
      delta: quantity,
      previousQty: 0,
      newQty: quantity,
      unit,
      reason: 'ยอดตั้งต้นเมื่อเพิ่มสินค้าใหม่',
      referenceNo: 'INIT-STOCK',
      performedBy: userId,
      performedByName: clampStr(userName, SCHEMA_LIMITS.displayNameMaxLength),
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${storeId}/products/${productId}`);
  }
}

export async function updateProductDetails(
  storeId: string,
  userId: string,
  productId: string,
  input: Omit<ProductFormInput, 'quantity'>,
): Promise<void> {
  const sku = sanitizeCode(input.sku, SCHEMA_LIMITS.skuMaxLength);
  const barcode = sanitizeCode(input.barcode, SCHEMA_LIMITS.barcodeMaxLength);
  const name = clampStr(input.name, SCHEMA_LIMITS.productNameMaxLength);
  const category = clampStr(input.category || 'สินค้าทั่วไป', SCHEMA_LIMITS.categoryMaxLength);
  const unit = clampStr(input.unit || 'ชิ้น', SCHEMA_LIMITS.unitMaxLength);
  const location = clampStr(input.location || 'โซนหลัก', SCHEMA_LIMITS.locationMaxLength);
  const minStock = Math.max(0, Math.min(SCHEMA_LIMITS.maxQuantity, Math.round(Number(input.minStock) || 0)));
  const targetStock = Math.max(
    minStock,
    Math.min(SCHEMA_LIMITS.maxQuantity, Math.round(Number(input.targetStock) || minStock * 2)),
  );
  const costPrice = Math.max(0, Math.min(SCHEMA_LIMITS.maxPrice, Number(input.costPrice) || 0));
  const sellPrice = Math.max(0, Math.min(SCHEMA_LIMITS.maxPrice, Number(input.sellPrice) || 0));
  const note = clampStr(input.note || '', SCHEMA_LIMITS.noteMaxLength);

  if (!name || !sku || !barcode) {
    throw new Error('ข้อมูลสินค้าไม่ครบถ้วน');
  }

  const productRef = doc(db, 'stores', storeId, 'products', productId);
  try {
    await updateDoc(productRef, {
      sku,
      barcode,
      name,
      category,
      unit,
      location,
      minStock,
      targetStock,
      costPrice,
      sellPrice,
      note,
      updatedBy: userId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}/products/${productId}`);
  }
}

export async function removeProduct(storeId: string, productId: string): Promise<void> {
  const productRef = doc(db, 'stores', storeId, 'products', productId);
  try {
    await deleteDoc(productRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stores/${storeId}/products/${productId}`);
  }
}

export interface StockMovementParams {
  productId: string;
  type: TransactionType;
  amount: number; // for IN/OUT: positive delta magnitude; for ADJUST: target absolute quantity
  reason: string;
  referenceNo?: string;
}

export async function recordStockMovement(
  storeId: string,
  userId: string,
  userName: string,
  params: StockMovementParams,
): Promise<{ previousQty: number; newQty: number }> {
  const productRef = doc(db, 'stores', storeId, 'products', params.productId);
  const txRef = doc(collection(db, 'stores', storeId, 'transactions'));
  const cleanAmount = Math.round(Number(params.amount) || 0);
  const cleanReason = clampStr(
    params.reason || (params.type === 'IN' ? 'รับเข้าสินค้า' : params.type === 'OUT' ? 'เบิกจ่ายสินค้า' : 'ปรับยอดตรวจนับ'),
    SCHEMA_LIMITS.reasonMaxLength,
  );
  const cleanRef = clampStr(params.referenceNo || '', SCHEMA_LIMITS.referenceNoMaxLength);
  const cleanUser = clampStr(userName || 'พนักงาน', SCHEMA_LIMITS.displayNameMaxLength);

  try {
    const result = await runTransaction(db, async (tx) => {
      const snap = await tx.get(productRef);
      if (!snap.exists()) {
        throw new Error('ไม่พบข้อมูลสินค้าในระบบ');
      }
      const product = snap.data() as Product;
      const previousQty = product.quantity;
      let newQty = previousQty;
      let delta = 0;

      if (params.type === 'IN') {
        if (cleanAmount <= 0) throw new Error('จำนวนรับเข้าต้องมากกว่า 0');
        delta = cleanAmount;
        newQty = previousQty + delta;
      } else if (params.type === 'OUT') {
        if (cleanAmount <= 0) throw new Error('จำนวนเบิกจ่ายต้องมากกว่า 0');
        delta = -cleanAmount;
        newQty = previousQty + delta;
      } else {
        if (cleanAmount < 0) throw new Error('ยอดคงเหลือใหม่ต้องไม่ติดลบ');
        newQty = cleanAmount;
        delta = newQty - previousQty;
        if (delta === 0) throw new Error('ยอดตรวจนับใหม่เท่ากับยอดปัจจุบัน');
      }

      if (newQty < 0) {
        throw new Error(`สินค้าคงเหลือไม่เพียงพอ (คงเหลือ ${previousQty} ${product.unit})`);
      }
      if (newQty > SCHEMA_LIMITS.maxQuantity) {
        throw new Error('จำนวนสินค้าเกินขีดจำกัดที่ระบบรองรับ');
      }

      tx.update(productRef, {
        quantity: newQty,
        updatedBy: userId,
        updatedAt: serverTimestamp(),
      });

      tx.set(txRef, {
        id: txRef.id,
        storeId,
        productId: product.id,
        productName: product.name,
        barcode: product.barcode,
        sku: product.sku,
        type: params.type,
        delta,
        previousQty,
        newQty,
        unit: product.unit,
        reason: cleanReason,
        referenceNo: cleanRef,
        performedBy: userId,
        performedByName: cleanUser,
        createdAt: serverTimestamp(),
      });

      return { previousQty, newQty };
    });

    return result;
  } catch (error) {
    if (error instanceof Error && !error.message.toLowerCase().includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}/transactions/${txRef.id}`);
  }
}

export async function updateMemberRoleStatus(
  storeId: string,
  memberId: string,
  role: MemberRole,
  status: MemberStatus,
  displayName: string,
): Promise<void> {
  const memberRef = doc(db, 'stores', storeId, 'members', memberId);
  try {
    await updateDoc(memberRef, {
      role,
      status,
      displayName: clampStr(displayName, SCHEMA_LIMITS.displayNameMaxLength),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}/members/${memberId}`);
  }
}

export async function seedSampleRetailProducts(
  storeId: string,
  userId: string,
  userName: string,
): Promise<void> {
  const sampleItems: ProductFormInput[] = [
    {
      sku: 'DRK-001',
      barcode: '8850123450011',
      name: 'น้ำดื่มบริสุทธิ์ 600 มล. (แพ็ค 12 ขวด)',
      category: 'เครื่องดื่ม',
      unit: 'แพ็ค',
      location: 'โซน A1-01',
      quantity: 48,
      minStock: 15,
      targetStock: 60,
      costPrice: 42,
      sellPrice: 59,
      note: 'สินค้าขายดีประจำร้าน ตรวจเช็กวันหมดอายุทุกสัปดาห์',
    },
    {
      sku: 'SNK-002',
      barcode: '8850123450028',
      name: 'บะหมี่กึ่งสำเร็จรูป รสต้มยำกุ้ง (กล่อง 30 ซอง)',
      category: 'อาหารแห้ง',
      unit: 'กล่อง',
      location: 'โซน A2-04',
      quantity: 6,
      minStock: 10,
      targetStock: 30,
      costPrice: 165,
      sellPrice: 210,
      note: 'ใกล้ถึงจุดสั่งซื้อซ้ำ',
    },
    {
      sku: 'DRK-003',
      barcode: '8850123450035',
      name: 'กาแฟปรุงสำเร็จพร้อมดื่ม 180 มล. (ถาด 6 กระป๋อง)',
      category: 'เครื่องดื่ม',
      unit: 'ถาด',
      location: 'โซน A1-03',
      quantity: 24,
      minStock: 12,
      targetStock: 36,
      costPrice: 78,
      sellPrice: 102,
      note: '',
    },
    {
      sku: 'HOM-004',
      barcode: '8850123450042',
      name: 'น้ำยาล้างจานสูตรเข้มข้น 500 มล.',
      category: 'ของใช้ในบ้าน',
      unit: 'ขวด',
      location: 'โซน B1-02',
      quantity: 0,
      minStock: 12,
      targetStock: 36,
      costPrice: 24,
      sellPrice: 35,
      note: 'สินค้าหมดสต็อก ต้องสั่งซื้อด่วน',
    },
    {
      sku: 'HOM-005',
      barcode: '8850123450059',
      name: 'กระดาษทิชชู่เช็ดหน้า 150 แผ่น (แพ็ค 4 กล่อง)',
      category: 'ของใช้ในบ้าน',
      unit: 'แพ็ค',
      location: 'โซน B2-01',
      quantity: 8,
      minStock: 10,
      targetStock: 25,
      costPrice: 89,
      sellPrice: 119,
      note: '',
    },
    {
      sku: 'DAI-006',
      barcode: '8850123450066',
      name: 'นม UHT รสจืด 225 มล. (ลัง 36 กล่อง)',
      category: 'นมและผลิตภัณฑ์นม',
      unit: 'ลัง',
      location: 'โซน A3-01',
      quantity: 19,
      minStock: 8,
      targetStock: 24,
      costPrice: 345,
      sellPrice: 420,
      note: '',
    },
    {
      sku: 'STN-007',
      barcode: '8850123450073',
      name: 'ปากกาลูกลื่นหมึกน้ำเงิน 0.5 มม. (กล่อง 12 ด้าม)',
      category: 'เครื่องเขียน',
      unit: 'กล่อง',
      location: 'โซน C1-05',
      quantity: 14,
      minStock: 5,
      targetStock: 20,
      costPrice: 54,
      sellPrice: 84,
      note: '',
    },
    {
      sku: 'ELC-008',
      barcode: '8850123450080',
      name: 'ถ่านอัลคาไลน์ขนาด AA (แพ็ค 4 ก้อน)',
      category: 'อุปกรณ์ไฟฟ้า',
      unit: 'แพ็ค',
      location: 'โซน C2-02',
      quantity: 4,
      minStock: 10,
      targetStock: 30,
      costPrice: 68,
      sellPrice: 95,
      note: 'วางใกล้เคาน์เตอร์คิดเงิน',
    },
  ];

  const batch = writeBatch(db);
  const cleanUser = clampStr(userName || 'ผู้ดูแลระบบ', SCHEMA_LIMITS.displayNameMaxLength);

  for (const item of sampleItems) {
    const productRef = doc(db, 'stores', storeId, 'products', `sample_${item.sku.toLowerCase().replace(/[^a-z0-9]/g, '_')}`);
    batch.set(productRef, {
      id: productRef.id,
      storeId,
      sku: item.sku,
      barcode: item.barcode,
      name: item.name,
      category: item.category,
      unit: item.unit,
      location: item.location,
      quantity: item.quantity,
      minStock: item.minStock,
      targetStock: item.targetStock,
      costPrice: item.costPrice,
      sellPrice: item.sellPrice,
      note: item.note,
      createdBy: userId,
      updatedBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (item.quantity > 0) {
      const txRef = doc(collection(db, 'stores', storeId, 'transactions'));
      batch.set(txRef, {
        id: txRef.id,
        storeId,
        productId: productRef.id,
        productName: item.name,
        barcode: item.barcode,
        sku: item.sku,
        type: 'IN',
        delta: item.quantity,
        previousQty: 0,
        newQty: item.quantity,
        unit: item.unit,
        reason: 'ตั้งต้นรายการสินค้าตัวอย่าง',
        referenceNo: 'SEED-INIT',
        performedBy: userId,
        performedByName: cleanUser,
        createdAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stores/${storeId}/products`);
  }
}
