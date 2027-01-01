import { doc, setDoc } from 'firebase/firestore';
import { ref, set } from 'firebase/database';
import {
  formatFirebaseError,
  getFirebaseServices,
  OperationType,
} from './firebase';
import type {
  Operator,
  Retailer,
  Transaction,
  WalletLedgerEntry,
} from '../types';

const STORAGE_KEYS = {
  operators: 'paymint_operators_v1',
  retailers: 'paymint_retailers_v1',
  transactions: 'paymint_transactions_v1',
  ledger: 'paymint_ledger_v1',
  theme: 'paymint_theme_v1',
};

export function loadLocalState<T>(key: keyof typeof STORAGE_KEYS, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS[key]);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveLocalState<T>(key: keyof typeof STORAGE_KEYS, value: T): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export async function syncTransactionToFirebase(
  txn: Transaction,
  enabled: boolean
): Promise<boolean> {
  if (!enabled) return false;
  try {
    const { db, rtdb } = getFirebaseServices();
    await setDoc(doc(db, 'transactions', txn.id), txn);
    await set(ref(rtdb, `transactions/${txn.id}`), txn);
    return true;
  } catch (err) {
    console.info(formatFirebaseError(err, OperationType.WRITE, `transactions/${txn.id}`));
    return false;
  }
}

export async function syncLedgerToFirebase(
  entry: WalletLedgerEntry,
  enabled: boolean
): Promise<boolean> {
  if (!enabled) return false;
  try {
    const { db } = getFirebaseServices();
    await setDoc(doc(db, 'wallet_ledger', entry.id), entry);
    return true;
  } catch (err) {
    console.info(formatFirebaseError(err, OperationType.WRITE, `wallet_ledger/${entry.id}`));
    return false;
  }
}

export async function syncOperatorToFirebase(
  operator: Operator,
  enabled: boolean
): Promise<boolean> {
  if (!enabled) return false;
  try {
    const { db } = getFirebaseServices();
    await setDoc(doc(db, 'operator_commissions', operator.id), {
      id: operator.id,
      name: operator.name,
      commissionRate: operator.commissionRate,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.info(
      formatFirebaseError(err, OperationType.UPDATE, `operator_commissions/${operator.id}`)
    );
    return false;
  }
}

export async function syncRetailerToFirebase(
  retailer: Retailer,
  enabled: boolean
): Promise<boolean> {
  if (!enabled) return false;
  try {
    const { db } = getFirebaseServices();
    await setDoc(doc(db, 'retailers', retailer.id), retailer);
    return true;
  } catch (err) {
    console.info(formatFirebaseError(err, OperationType.UPDATE, `retailers/${retailer.id}`));
    return false;
  }
}
