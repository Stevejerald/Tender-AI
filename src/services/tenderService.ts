import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, auth } from './firebase';

export interface TenderSubmission {
  id?: string;
  tender_text: string;
  result: any;
  userId: string;
  createdAt: any;
}

export const logTenderSubmission = async (tender_text: string, result: any) => {
  const tenderRef = collection(db, 'tenders');
  await addDoc(tenderRef, {
    tender_text,
    result,
    userId: auth.currentUser?.uid || 'anonymous',
    createdAt: serverTimestamp()
  });
};

export const getTenderHistory = async (count = 10) => {
  const tenderRef = collection(db, 'tenders');
  const q = query(tenderRef, orderBy('createdAt', 'desc'), limit(count));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as TenderSubmission));
};
