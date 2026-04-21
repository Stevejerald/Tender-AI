import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  limit, 
  doc, 
  setDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { getEmbedding } from './gemini';
import Fuse from 'fuse.js';

export interface Product {
  id?: string;
  item_code: string;
  product_name: string;
  category: string;
  description: string;
  normalized_attributes: any;
  brand: string;
  embedding?: number[];
  search_text?: string;
}

export const indexProducts = async (products: Product[]) => {
  const batchSize = 10; // Simple batching for API rate limits
  for (let i = 0; i < products.length; i += batchSize) {
    const chunk = products.slice(i, i + batchSize);
    await Promise.all(chunk.map(async (p) => {
      const searchText = `${p.product_name} ${p.category} ${p.description} ${JSON.stringify(p.normalized_attributes)}`;
      const embedding = await getEmbedding(searchText);
      const productRef = doc(db, 'products', p.item_code.replace(/\//g, '_')); // safe ID
      await setDoc(productRef, {
        ...p,
        search_text: searchText,
        embedding,
        updatedAt: serverTimestamp()
      });
    }));
    console.log(`Indexed ${i + chunk.length} products...`);
  }
};

export const searchRelevantProducts = async (tenderText: string, category?: string) => {
  const productsCol = collection(db, 'products');
  let q = query(productsCol, limit(100)); // Sample some for local vector search
  
  if (category) {
    q = query(productsCol, where('category', '==', category), limit(100));
  }

  const snapshot = await getDocs(q);
  const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

  if (products.length === 0) return [];

  // Simple keyword pre-filtering if many products
  const fuse = new Fuse(products, {
    keys: ['product_name', 'description', 'search_text'],
    threshold: 0.4
  });
  
  const keywordResults = fuse.search(tenderText).map(r => r.item);
  if (keywordResults.length > 0) {
    return keywordResults.slice(0, 5);
  }

  return products.slice(0, 5); // Return some defaults if no fuzzy matches
};

function cosineSimilarity(vecA: number[], vecB: number[]) {
  const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
  const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
  const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (magA * magB);
}

export const vectorSearch = async (queryText: string, topK = 5) => {
  const queryEmbedding = await getEmbedding(queryText);
  const productsCol = collection(db, 'products');
  const snapshot = await getDocs(productsCol);
  const products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

  const scored = products
    .filter(p => p.embedding)
    .map(p => ({
      product: p,
      score: cosineSimilarity(queryEmbedding, p.embedding!)
    }))
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, topK).map(s => s.product);
};
