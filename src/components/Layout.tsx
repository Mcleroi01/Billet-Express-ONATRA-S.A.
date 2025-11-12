import { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { LogOut, Train } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  sidebar?: ReactNode;
}

export function Layout({ children, sidebar }: LayoutProps) {
  const { profile, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-[#003C8F] to-[#0073CF] rounded-xl flex items-center justify-center shadow-md">
              <Train className="w-7 h-7 text-[#F9A825]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#0D1B2A]">Billet Express</h1>
              <p className="text-xs text-gray-600">ONATRA S.A.</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-semibold text-[#0D1B2A]">{profile?.full_name}</p>
              <p className="text-xs text-gray-600 capitalize">{profile?.role}</p>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-all"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm font-medium">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {sidebar && (
          <aside className="w-64 min-h-[calc(100vh-73px)] bg-white border-r border-gray-200">
            {sidebar}
          </aside>
        )}
        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
