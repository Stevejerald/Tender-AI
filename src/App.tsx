/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Settings, 
  History, 
  Database, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Upload,
  MessageSquare,
  ChevronRight,
  FileText,
  LogIn,
  LogOut
} from 'lucide-react';
import { cn } from './lib/utils';
import { auth } from './services/firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from 'firebase/auth';
import { TenderAnalyzer } from './components/TenderAnalyzer';
import { AdminPanel } from './components/AdminPanel';
import { HistoryPanel } from './components/HistoryPanel';

type View = 'analyzer' | 'admin' | 'history';

export default function App() {
  const [view, setView] = useState<View>('analyzer');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const navItems = [
    { id: 'analyzer', icon: Search, label: 'Suggest Product' },
    { id: 'history', icon: History, label: 'Past Tenders' },
    { id: 'admin', icon: Settings, label: 'Admin & Catalog' },
  ];

  if (authLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-4">
          <Search className="animate-bounce text-blue-600" size={48} />
          <p className="text-sm font-medium text-slate-500 animate-pulse">Initializing TENDER AI...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="max-w-md w-full p-8 bg-white rounded-3xl border border-slate-200 shadow-xl text-center space-y-8 animate-in fade-in zoom-in duration-500">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Search size={32} />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Tender AI Pro</h2>
            <p className="text-slate-500 text-sm">Sign in with your Google account to access clinical matching and self-learning nodes.</p>
          </div>
          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-blue-200 active:scale-95"
          >
            <LogIn size={20} />
            Sign in with Google
          </button>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Authorized Personnel Only</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#F8FAFC] text-slate-800 font-sans overflow-hidden" id="app-root">
      {/* Sidebar - Clean Minimalist Style */}
      <aside className="w-64 border-r border-slate-200 bg-white flex flex-col" id="sidebar">
        <div className="p-6 mb-4">
          <div className="flex items-center gap-2 text-blue-600 font-bold text-xl">
            <Search size={28} />
            <span>TenderAI</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setView(item.id as View)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-all",
                view === item.id 
                  ? "bg-blue-50 text-blue-600 border-r-4 border-blue-600 rounded-r-none" 
                  : "text-slate-600 hover:bg-slate-50"
              )}
              id={`nav-${item.id}`}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 mt-auto border-t border-slate-100 flex flex-col gap-4">
          <div className="bg-slate-50 rounded-xl p-4">
            <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Session Node</p>
            <div className="flex items-center text-xs font-semibold text-slate-700">
              <div className="w-2 h-2 rounded-full bg-green-500 mr-2"></div>
              {user.email?.split('@')[0]}
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-400 hover:text-red-600 transition-colors"
          >
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-8 shrink-0">
          <h1 className="text-lg font-semibold text-slate-800">
            {navItems.find(n => n.id === view)?.label}
          </h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center text-xs text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full font-medium">
              <span className="mr-2">Model:</span>
              <span className="text-blue-600">Gemini 3 Flash</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold uppercase overflow-hidden">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" className="w-full h-full object-cover" referrerpolicy="no-referrer" />
              ) : (
                user.email?.[0] || 'U'
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto" id="main-content">
          <div className="max-w-6xl mx-auto p-8">
            {view === 'analyzer' && <TenderAnalyzer />}
            {view === 'admin' && <AdminPanel />}
            {view === 'history' && <HistoryPanel />}
          </div>
        </main>
      </div>
    </div>
  );
}
