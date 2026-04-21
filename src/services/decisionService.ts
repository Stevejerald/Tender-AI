import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  limit, 
  serverTimestamp,
  orderBy
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { getEmbedding } from './gemini';

export interface Decision {
  id?: string;
  original_requirement: string;
  product_code: string;
  status: 'Comply' | 'Deviated';
  remark: string;
  userId: string;
  createdAt: any;
  requirement_embedding?: number[];
}

export const saveDecision = async (original_requirement: string, product_code: string, status: 'Comply' | 'Deviated', remark: string) => {
  const requirement_embedding = await getEmbedding(original_requirement);
  const decisionRef = collection(db, 'decisions');
  await addDoc(decisionRef, {
    original_requirement,
    product_code,
    status,
    remark,
    userId: auth.currentUser?.uid || 'anonymous',
    createdAt: serverTimestamp(),
    requirement_embedding
  });
};

export const getRelevantDecisions = async (tenderText: string, topK = 3) => {
  const decisionsCol = collection(db, 'decisions');
  // Since we can't do vector search on Firestore easily, we fetch recent ones or pre-filter
  // Or do a local vector search if volume is low enough
  const q = query(decisionsCol, orderBy('createdAt', 'desc'), limit(50));
  const snapshot = await getDocs(q);
  const decisions = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Decision));

  if (decisions.length === 0) return [];

  const queryEmbedding = await getEmbedding(tenderText);

  const scored = decisions
    .filter(d => d.requirement_embedding)
    .map(d => ({
      decision: d,
      score: cosineSimilarity(queryEmbedding, d.requirement_embedding!)
    }))
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, topK).map(s => s.decision);
};

function cosineSimilarity(vecA: number[], vecB: number[]) {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (magA * magB);
}
