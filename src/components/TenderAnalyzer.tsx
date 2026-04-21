import React, { useState } from 'react';
import { Search, Loader2, CheckCircle2, AlertCircle, Save, Info, Settings, Upload } from 'lucide-react';
import { cn } from '../lib/utils';
import { vectorSearch } from '../services/productService';
import { getRelevantDecisions, saveDecision } from '../services/decisionService';
import { generateSuggestion } from '../services/gemini';
import { logTenderSubmission } from '../services/tenderService';
import { motion, AnimatePresence } from 'motion/react';

export const TenderAnalyzer = () => {
  const [specText, setSpecText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [feedbackMode, setFeedbackMode] = useState(false);
  const [feedbackStatus, setFeedbackStatus] = useState<'Comply' | 'Deviated'>('Comply');
  const [remark, setRemark] = useState('');

  const handleAnalyze = async () => {
    if (!specText.trim()) return;
    setLoading(true);
    try {
      // 1. Vector search relevant products
      const products = await vectorSearch(specText, 5);
      
      // 2. Fetch relevant past decisions
      const pastDecisions = await getRelevantDecisions(specText, 3);
      
      // 3. Generate suggestion via Gemini
      const analysis = await generateSuggestion(specText, products, pastDecisions);
      
      setResult({
        ...analysis,
        originalProducts: products,
        relevantDecisions: pastDecisions
      });

      // 4. Log the submission
      await logTenderSubmission(specText, analysis);
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveFeedback = async () => {
    if (!result) return;
    try {
      await saveDecision(specText, result.bestMatchCode, feedbackStatus, remark);
      alert("System learned this decision for future tenders!");
      setFeedbackMode(false);
    } catch (error) {
      console.error("Failed to save decision:", error);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500" id="tender-analyzer">
      {/* Search Input Section */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" id="input-section">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Tender Specification</h2>
          <button 
            onClick={() => setSpecText('')}
            className="text-xs text-blue-600 font-semibold hover:text-blue-700 transition-colors"
          >
            Clear Text
          </button>
        </div>
        <div className="p-6">
          <textarea
            value={specText}
            onChange={(e) => setSpecText(e.target.value)}
            placeholder="Paste the technical specification here... (e.g. Need absorbable suture, chromic catgut, size 1, 76cm length, 45mm round body needle)"
            className="w-full h-48 p-4 text-sm leading-relaxed text-slate-700 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none transition-all"
            id="spec-input"
          />
        </div>
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
           <div className="flex items-center gap-4 text-slate-400">
             <label className="flex items-center gap-2 cursor-pointer hover:text-blue-600 transition-colors text-[10px] uppercase font-bold tracking-wider">
               <Upload size={14} />
               <span>Upload Specification</span>
               <input 
                 type="file" 
                 accept=".txt" 
                 className="hidden" 
                 onChange={async (e) => {
                   const file = e.target.files?.[0];
                   if (file) {
                     const text = await file.text();
                     setSpecText(text);
                   }
                 }}
               />
             </label>
           </div>
          <button
            onClick={handleAnalyze}
            disabled={loading || !specText}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-blue-200",
              (loading || !specText) ? "opacity-30 cursor-not-allowed shadow-none" : "hover:bg-blue-700 active:scale-[0.98]"
            )}
            id="analyze-btn"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
            <span>Analyze & Suggest Match</span>
          </button>
        </div>
      </section>

      {/* Result Section */}
      <AnimatePresence mode="wait">
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
            id="analysis-result"
          >
            <div className="lg:col-span-8 space-y-6">
              {/* Primary Match Card */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 relative overflow-hidden">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">Best AI Match</p>
                    <h3 className="text-2xl font-bold text-slate-900">{result.productName}</h3>
                  </div>
                  <div className={cn(
                    "px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5",
                    result.status === 'Comply' ? "badge-comply" : "badge-deviated"
                  )}>
                    {result.status === 'Comply' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                    {result.status.toUpperCase()}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="bg-slate-50 p-4 rounded-xl">
                    <p className="text-[10px] text-slate-400 uppercase mb-1 font-bold tracking-wider">Product Code</p>
                    <p className="text-lg font-mono font-bold text-slate-800 tracking-tighter">{result.bestMatchCode}</p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl">
                    <p className="text-[10px] text-slate-400 uppercase mb-1 font-bold tracking-wider">Compliance Status</p>
                    <p className="text-lg font-semibold text-slate-800">{result.status}</p>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                  <h4 className="text-sm font-bold text-slate-700 mb-3">Intelligent Reasoning</h4>
                  <div className="bg-blue-50 border-l-4 border-blue-400 p-5 rounded-r-xl">
                    <p className="text-sm text-blue-900 italic leading-relaxed whitespace-pre-wrap">"{result.remarks}"</p>
                  </div>
                  
                  {result.deviations?.length > 0 && (
                    <div className="mt-4 p-5 bg-amber-50 border-l-4 border-amber-400 rounded-r-xl">
                      <p className="text-xs font-bold text-amber-800 uppercase tracking-wider mb-2">Detected Deviations</p>
                      <ul className="list-disc list-inside text-sm text-amber-900 space-y-1 opacity-80 font-medium">
                        {result.deviations.map((dev: string, i: number) => (
                          <li key={i}>{dev}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Admin Override Section (Self-Learning UI) */}
              {!feedbackMode ? (
                <div className="bg-slate-800 rounded-2xl p-6 text-white shadow-xl shadow-slate-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center text-blue-400">
                        <Settings size={24} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-lg">Improve Intelligence</h4>
                        <p className="text-xs text-slate-400">Adjust clinical decision to train the model for future matches</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setFeedbackMode(true)}
                      className="bg-white text-slate-900 px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm hover:bg-white/90 transition-all active:scale-95"
                    >
                      Provide Feedback
                    </button>
                  </div>
                </div>
              ) : (
                <motion.div 
                   initial={{ opacity: 0, scale: 0.98 }}
                   animate={{ opacity: 1, scale: 1 }}
                   className="bg-slate-900 rounded-2xl p-8 text-white shadow-2xl space-y-6"
                   id="feedback-form"
                >
                  <div>
                    <h4 className="text-xl font-bold mb-1">Human Decision Correction</h4>
                    <p className="text-xs text-slate-400 uppercase tracking-widest font-medium">Knowledge Graph Injection</p>
                  </div>
                  
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setFeedbackStatus('Comply')}
                      className={cn(
                        "flex-1 p-4 rounded-xl border-2 transition-all flex flex-col gap-2 items-center",
                        feedbackStatus === 'Comply' ? "bg-green-600/20 border-green-500" : "bg-white/5 border-transparent hover:bg-white/10"
                      )}
                    >
                      <CheckCircle2 size={24} className={feedbackStatus === 'Comply' ? "text-green-400" : "text-slate-500"} />
                      <span className="text-xs font-bold uppercase tracking-widest">Mark Comply</span>
                    </button>
                    <button 
                      onClick={() => setFeedbackStatus('Deviated')}
                      className={cn(
                        "flex-1 p-4 rounded-xl border-2 transition-all flex flex-col gap-2 items-center",
                        feedbackStatus === 'Deviated' ? "bg-amber-600/20 border-amber-500" : "bg-white/5 border-transparent hover:bg-white/10"
                      )}
                    >
                      <AlertCircle size={24} className={feedbackStatus === 'Deviated' ? "text-amber-400" : "text-slate-500"} />
                      <span className="text-xs font-bold uppercase tracking-widest">Mark Deviated</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase text-slate-500 tracking-widest">Substitution Remark / Instruction</label>
                    <textarea 
                      value={remark}
                      onChange={(e) => setRemark(e.target.value)}
                      placeholder="Explain why this product is acceptable for this requirement..."
                      className="w-full bg-white/5 border border-white/10 p-4 rounded-xl text-sm focus:border-blue-500/50 outline-none h-32 transition-all"
                    />
                  </div>

                  <div className="flex gap-4 pt-2">
                    <button 
                      onClick={handleSaveFeedback}
                      className="flex-1 bg-blue-600 text-white py-3.5 rounded-xl font-bold text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/40"
                    >
                      <Save size={18} /> Commit to Memory
                    </button>
                    <button 
                      onClick={() => setFeedbackMode(false)}
                      className="px-8 py-3.5 rounded-xl font-bold text-sm bg-white/5 hover:bg-white/10 transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.div>
              )}
            </div>

            <aside className="lg:col-span-4 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 overflow-hidden">
                <div className="flex items-center gap-2 mb-6">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                    <Info size={16} />
                  </div>
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400">Context Nodes</h4>
                </div>
                
                <div className="space-y-8">
                   <div>
                    <h5 className="text-[10px] font-bold uppercase text-slate-500 mb-4 flex items-center justify-between">
                      <span>Vector Candidates</span>
                      <span className="px-2 py-0.5 bg-slate-100 rounded-full text-slate-500">Top 5</span>
                    </h5>
                    <div className="space-y-3">
                      {result.originalProducts?.map((p: any) => (
                        <div key={p.item_code} className="p-3 bg-slate-50 border border-slate-100 rounded-xl group hover:bg-blue-50 hover:border-blue-100 transition-all cursor-default">
                          <p className="text-[10px] font-mono font-bold text-slate-800 mb-0.5">{p.item_code}</p>
                          <p className="text-[11px] font-medium text-slate-500 group-hover:text-blue-700 transition-colors truncate">{p.product_name}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h5 className="text-[10px] font-bold uppercase text-slate-500 mb-4">Learned Knowledge</h5>
                    {result.relevantDecisions?.length > 0 ? (
                      <div className="space-y-3">
                        {result.relevantDecisions.map((d: any, i: number) => (
                          <div key={i} className="p-3 bg-blue-900 text-white rounded-xl border-l-4 border-blue-400 shadow-md">
                            <p className="text-[9px] font-mono opacity-50 mb-1">Decision ID: {d.id?.slice(0,8)}</p>
                            <p className="text-[11px] leading-snug font-medium italic">"{d.remark}"</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        <p className="text-[11px] font-medium text-slate-400 italic">No historical nodes matched this pattern yet.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
