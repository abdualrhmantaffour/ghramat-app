import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

// الصق إعدادات مشروعك من Firebase Console هنا (أو ضعها في ملف .env)
const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyCAnwH4R9WlRhyBBWoX-S7SMdw2QjuMPYA',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'ghramat.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'ghramat',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'ghramat.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '883128845593',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:883128845593:web:a53ce8a1b6a31a79637188',
};

export const isFirebaseConfigured =
  firebaseConfig.apiKey !== 'YOUR_API_KEY' &&
  firebaseConfig.projectId !== 'YOUR_PROJECT_ID' &&
  Boolean(firebaseConfig.projectId);

let db = null;
if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
}

export { db };
