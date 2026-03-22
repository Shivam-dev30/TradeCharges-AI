import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Calculator, 
  BookOpen, 
  MessageSquare, 
  ShieldCheck, 
  Info, 
  Menu, 
  X,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  LogOut,
  LogIn,
  User as UserIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db } from './firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Pages
import Dashboard from './pages/Dashboard';
import ChargesCalculator from './pages/ChargesCalculator';
import TaxCalculator from './pages/TaxCalculator';
import TaxGuide from './pages/TaxGuide';
import AuditChecker from './pages/AuditChecker';
import ChatAssistant from './pages/ChatAssistant';
import About from './pages/About';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        // Ensure user document exists
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            createdAt: new Date().toISOString(),
            taxRegime: 'new',
            annualSalary: 0
          });
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const login = async () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    setLoginError(null);
    
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error("Login failed", error);
      if (error.code === 'auth/popup-blocked') {
        setLoginError("Popup blocked! Please allow popups for this site.");
      } else if (error.code === 'auth/cancelled-popup-request') {
        setLoginError("Login request was cancelled. Please try again.");
      } else {
        setLoginError("Login failed. Please try again.");
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const logout = () => signOut(auth);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'charges', label: 'Charges Calculator', icon: Calculator },
    { id: 'tax-calc', label: 'Tax Calculator', icon: Calculator },
    { id: 'tax-guide', label: 'Tax Guide', icon: BookOpen },
    { id: 'audit', label: 'Audit Checker', icon: ShieldCheck },
    { id: 'chat', label: 'AI Assistant', icon: MessageSquare },
    { id: 'about', label: 'About', icon: Info },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed top-0 left-0 z-40 h-screen transition-transform bg-zinc-900 border-r border-zinc-800",
          isSidebarOpen ? "w-64 translate-x-0" : "w-20 -translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex flex-col h-full px-3 py-4">
          <div className="flex items-center justify-between mb-8 px-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <TrendingUp className="text-zinc-950 w-6 h-6" />
              </div>
              {isSidebarOpen && <span className="text-xl font-bold tracking-tight">TradeCharges AI</span>}
            </div>
          </div>

          <nav className="flex-1 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "flex items-center w-full p-3 rounded-xl transition-all duration-200 group",
                  activeTab === item.id 
                    ? "bg-emerald-500/10 text-emerald-500" 
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                )}
              >
                <item.icon className={cn("w-6 h-6 shrink-0", activeTab === item.id ? "text-emerald-500" : "text-zinc-400 group-hover:text-zinc-100")} />
                {isSidebarOpen && <span className="ml-3 font-medium">{item.label}</span>}
              </button>
            ))}
          </nav>

          <div className="mt-auto pt-4 border-t border-zinc-800">
            {loginError && (
              <div className="mb-4 p-2 bg-red-500/10 border border-red-500/20 rounded-lg text-[10px] text-red-400 text-center">
                {loginError}
              </div>
            )}
            {user ? (
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-3 overflow-hidden">
                  <img src={user.photoURL || ''} alt="" className="w-10 h-10 rounded-full border border-zinc-700" />
                  {isSidebarOpen && (
                    <div className="overflow-hidden">
                      <p className="text-sm font-medium truncate">{user.displayName}</p>
                      <button onClick={logout} className="text-xs text-zinc-500 hover:text-red-400 flex items-center gap-1">
                        <LogOut className="w-3 h-3" /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <button 
                onClick={login}
                disabled={isLoggingIn}
                className={cn(
                  "flex items-center w-full p-3 rounded-xl bg-emerald-500 text-zinc-950 font-bold hover:bg-emerald-400 transition-colors",
                  isLoggingIn && "opacity-50 cursor-not-allowed"
                )}
              >
                {isLoggingIn ? (
                  <div className="w-6 h-6 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin shrink-0 mx-auto" />
                ) : (
                  <>
                    <LogIn className="w-6 h-6 shrink-0" />
                    {isSidebarOpen && <span className="ml-3">Sign In</span>}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "transition-all duration-300 min-h-screen",
        isSidebarOpen ? "md:ml-64" : "md:ml-20"
      )}>
        <header className="sticky top-0 z-30 bg-zinc-950/80 backdrop-blur-md border-bottom border-zinc-800 px-6 py-4 flex items-center justify-between">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-lg hover:bg-zinc-800 text-zinc-400"
          >
            {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs text-zinc-500">Market Status</span>
              <span className="text-xs font-medium text-emerald-500 flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                Live (NSE/BSE)
              </span>
            </div>
          </div>
        </header>

        <div className="p-6 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && <Dashboard user={user} onNavigate={setActiveTab} />}
              {activeTab === 'charges' && <ChargesCalculator user={user} />}
              {activeTab === 'tax-calc' && <TaxCalculator user={user} />}
              {activeTab === 'tax-guide' && <TaxGuide />}
              {activeTab === 'audit' && <AuditChecker />}
              {activeTab === 'chat' && <ChatAssistant />}
              {activeTab === 'about' && <About />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
