import { getApp, getApps, initializeApp } from 'firebase/app';
import type { FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import type { Auth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAYCkJJxvHBZ8A4DEvMGQW24bekPXwyyz8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'egygram-78eab.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'egygram-78eab',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'egygram-78eab.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '518340130361',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:518340130361:web:bd1112c88b0c95cbefbfe8',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-GYJN90GXP9',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

export const firebaseApp: FirebaseApp | null = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const firebaseAuth: Auth | null = firebaseApp ? getAuth(firebaseApp) : null;
export const firebaseDb: Firestore | null = firebaseApp ? getFirestore(firebaseApp) : null;
