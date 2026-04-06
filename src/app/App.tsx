import { useState, useEffect } from 'react';
import { AdminLogin } from '@/app/components/AdminLogin';
import { Dashboard } from '@/app/components/Dashboard';
import { AppProvider, useAppContext } from '@/context/AppContext';
import { supabase } from '@/lib/supabase';
import { Toaster } from '@/app/components/ui/sonner';
import { Loader2 } from 'lucide-react';

function AppContent() {
  const { setIsAdmin } = useAppContext();
  const [currentView, setCurrentView] = useState<string>('loading');
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        setIsAdmin(true);
        setCurrentView('admin-dashboard');
      } else {
        setIsAdmin(false);
        setCurrentView('login');
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        setIsAdmin(true);
        setCurrentView('admin-dashboard');
      } else {
        setIsAdmin(false);
        setCurrentView('login');
      }
    });

    return () => subscription.unsubscribe();
  }, [setIsAdmin]);

  const handleNavigate = (view: string) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (currentView === 'loading') {
    return (
      <div className="min-h-screen bg-[#0d1f0f] flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-[#059669] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d1f0f]">
      {/* App Content */}
      <div className="mx-auto bg-[#0d1f0f] min-h-screen relative">
        <div className="relative">
          {currentView === 'login' ? (
            <AdminLogin onNavigate={handleNavigate} />
          ) : (
            <Dashboard onNavigate={handleNavigate} />
          )}
        </div>

        <Toaster position="top-center" expand={false} richColors />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
