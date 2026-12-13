import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: "AIzaSyALXmZYUTQWht8dspbXXYuWU1sjWL3xsJk",
  authDomain: "gen-lang-client-0640189122.firebaseapp.com",
  databaseURL: "https://gen-lang-client-0640189122-default-rtdb.firebaseio.com",
  projectId: "gen-lang-client-0640189122",
  storageBucket: "gen-lang-client-0640189122.firebasestorage.app",
  messagingSenderId: "127017214921",
  appId: "1:127017214921:web:08f194d182aa3c5eff7e18",
  firestoreDatabaseId: "ai-studio-kitkatinvestdail-4ed178d5-2127-495d-b0ae-c7706545d379"
};

// Initialize Firebase only once
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export default app;
