import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Simple connection test
async function testConnection() {
  try {
    // Attempting to read a non-existent doc to trigger a server check
    await getDocFromServer(doc(db, '_internal_', 'probe'));
  } catch (error: any) {
    if (error?.message?.includes('offline')) {
      console.error("Firebase connection check failed. Please ensure secret keys are configured.");
    }
  }
}
testConnection();
