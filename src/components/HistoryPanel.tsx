import React, { useEffect, useState } from 'react';
import { getTenderHistory, TenderSubmission } from '../services/tenderService';
import { History, Clock, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export const HistoryPanel = () => {
  const [history, setHistory] = useState<TenderSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      const data = await getTenderHistory(20);
      setHistory(data);
      setLoading(false);
    };
    fetchHistory();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64 font-mono text-[10px] animate-pulse">Retrieving historical data...</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500" id="history-panel">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Audit Trail</h2>
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">{history.length} Entries Logged</span>
        </div>

        <div className="divide-y divide-slate-100">
          {history.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <History size={48} className="mx-auto text-slate-200" />
              <p className="text-slate-400 font-medium italic">No historical nodes recorded in this cycle.</p>
            </div>
          ) : (
            history.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: index * 0.03 }}
                className="group py-6 px-8 grid grid-cols-1 md:grid-cols-12 gap-6 hover:bg-slate-50 transition-all cursor-pointer items-center"
              >
                <div className="md:col-span-3 space-y-1">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Clock size={12} />
                    <span className="text-[10px] font-mono uppercase tracking-tight">
                      {item.createdAt?.toDate().toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-tight">Subm. Node {item.id?.slice(-6).toUpperCase()}</p>
                </div>

                <div className="md:col-span-6">
                   <p className="text-sm text-slate-600 line-clamp-1 italic pr-8">
                     "{item.tender_text}"
                   </p>
                </div>

                <div className="md:col-span-3 flex items-center justify-end gap-4">
                   <div className={cn(
                     "px-3 py-1 text-[10px] font-bold uppercase rounded-full border shadow-sm",
                     item.result?.status === 'Comply' ? "badge-comply" : "badge-deviated"
                   )}>
                     {item.result?.status || 'Process'}
                   </div>
                   <div className="w-8 h-8 rounded-lg flex items-center justify-center border border-transparent group-hover:border-slate-200 group-hover:bg-white transition-all">
                     <ChevronRight size={16} className="text-slate-300 group-hover:text-blue-600 transition-colors" />
                   </div>
                </div>
              </motion.div>
            )
          ))}
        </div>
      </div>
    </div>
  );
};
