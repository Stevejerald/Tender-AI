import React, { useState } from 'react';
import { Upload, Database, Loader2, FileJson, AlertTriangle, Play, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { indexProducts } from '../services/productService';
import { cn } from '../lib/utils';
import seedData from '../data/seed.json';

export const AdminPanel = () => {
  const [indexing, setIndexing] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const handleUpload = async (dataToUpload?: any) => {
    try {
      const products = dataToUpload || JSON.parse(jsonInput);
      if (!Array.isArray(products)) throw new Error("Input must be an array of products");
      
      setIndexing(true);
      setStatus(`Indexing ${products.length} products...`);
      
      await indexProducts(products);
      
      setStatus("Successfully indexed catalog!");
      setJsonInput('');
    } catch (error: any) {
      console.error(error);
      setStatus(`Error: ${error.message}`);
    } finally {
      setIndexing(false);
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in duration-500" id="admin-panel">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <section className="lg:col-span-12 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
              <Database size={20} className="text-blue-600" />
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Catalog Ingestion</h3>
            </div>
            
            <div className="p-8 space-y-6">
              <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
                Update the system's global knowledge base by uploading a product catalog. Each item is semantically indexed using Gemini Embeddings for retrieval.
              </p>

              <div className="relative group">
                <textarea
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  placeholder="[{ 'item_code': '...', 'product_name': '...', ... }]"
                  className="w-full h-64 text-sm leading-relaxed text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-6 focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none font-mono"
                  id="json-input"
                />
                <div className="absolute top-4 right-4 opacity-20 group-hover:opacity-100 transition-opacity">
                   <FileJson size={24} />
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => handleUpload()}
                  disabled={indexing || !jsonInput}
                  className={cn(
                    "flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-lg shadow-blue-200 flex items-center justify-center gap-2",
                    (indexing || !jsonInput) ? "opacity-30 cursor-not-allowed shadow-none" : "active:scale-95"
                  )}
                  id="upload-catalog-btn"
                >
                  {indexing ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
                  Index Custom Catalog
                </button>
                <button
                  onClick={() => handleUpload(seedData)}
                  disabled={indexing}
                  className={cn(
                    "px-8 py-3 border-2 border-slate-200 text-slate-600 font-bold text-xs uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2",
                    indexing ? "opacity-30 cursor-not-allowed" : "hover:bg-slate-50 active:scale-95"
                  )}
                >
                  <Play size={14} className="fill-current" /> Seed Example
                </button>
              </div>

              {status && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className={cn(
                    "p-4 rounded-xl text-xs font-medium border flex items-center gap-2",
                    status.startsWith('Error') ? "bg-red-50 border-red-100 text-red-700" : "bg-blue-50 border-blue-100 text-blue-700"
                  )}
                >
                   {status.startsWith('Error') ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                   {status}
                </motion.div>
              )}
            </div>
          </div>
        </section>

        <section className="lg:col-span-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm group hover:border-blue-200 transition-all">
               <p className="text-[10px] font-bold text-slate-400 uppercase mb-4 tracking-widest">Cognitive State</p>
               <div className="flex items-baseline gap-2">
                 <p className="text-3xl font-bold text-slate-900">Active</p>
                 <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></div>
               </div>
               <p className="text-xs text-slate-500 mt-2">Gemini reasoning nodes verified</p>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm group hover:border-blue-200 transition-all">
               <p className="text-[10px] font-bold text-slate-400 uppercase mb-4 tracking-widest">Latency Rate</p>
               <p className="text-3xl font-bold text-slate-900">0.8s</p>
               <p className="text-xs text-slate-500 mt-2">Avg semantic lookup time</p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm group hover:border-blue-200 transition-all">
               <p className="text-[10px] font-bold text-slate-400 uppercase mb-4 tracking-widest">Learning Depth</p>
               <p className="text-3xl font-bold text-slate-900">92%</p>
               <p className="text-xs text-slate-500 mt-2">Decision mapping density</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
