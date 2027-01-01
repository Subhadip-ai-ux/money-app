import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import {
  getFirestore,
  doc,
  getDoc,
  type Firestore,
} from 'firebase/firestore';

export const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyD23pHK7XGN75JdX3lW5qxNEwJ6u22ZA4',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    'techsupport-fd451.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://techsupport-fd451-default-rtdb.firebaseio.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || 'techsupport-fd451',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'techsupport-fd451.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '20963313600',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:20963313600:web:d119a03c84662b333caa25',
};

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  rtdb: Database;
}

let cachedServices: FirebaseServices | null = null;

export function getFirebaseServices(): FirebaseServices {
  if (cachedServices) {
    return cachedServices;
  }
  const app =
    getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  const rtdb = getDatabase(app);
  cachedServices = { app, auth, db, rtdb };
  return cachedServices;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirebaseSyncStatus {
  connected: boolean;
  mode: 'cloud' | 'local-fallback';
  projectId: string;
  message: string;
  lastChecked: string;
}

export function formatFirebaseError(
  error: unknown,
  operation: OperationType,
  path: string
): string {
  const errMsg = error instanceof Error ? error.message : String(error);
  return `[Firebase ${operation} ${path}] ${errMsg}`;
}

export async function checkFirebaseConnection(): Promise<FirebaseSyncStatus> {
  const now = new Date().toISOString();
  try {
    const { db } = getFirebaseServices();
    await getDoc(doc(db, 'paymint_meta', 'health'));
    return {
      connected: true,
      mode: 'cloud',
      projectId: firebaseConfig.projectId,
      message: 'Synced with Cloud Firestore',
      lastChecked: now,
    };
  } catch (error) {
    const errText = error instanceof Error ? error.message : String(error);
    const isPermission =
      errText.toLowerCase().includes('permission') ||
      errText.toLowerCase().includes('insufficient');
    return {
      connected: false,
      mode: 'local-fallback',
      projectId: firebaseConfig.projectId,
      message: isPermission
        ? 'Connected to project; deploy firestore.rules to enable cloud writes'
        : 'Running in offline-ready local mode until Firebase is reachable',
      lastChecked: now,
    };
  }
}
