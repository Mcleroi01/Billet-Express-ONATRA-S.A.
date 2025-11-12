import { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { Ticket, History, ScanLine, Plus } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { Sale } from '../../lib/database.types';

const navItems = [
  { to: '/agent', icon: Ticket, label: 'Vente de Billets' },
  { to: '/agent/history', icon: History, label: 'Historique' },
  { to: '/agent/scanner', icon: ScanLine, label: 'Scanner QR' },
];

interface SaleWithDetails extends Sale {
  ticket_info?: {
    client_name: string;
    route_departure: string;
    route_arrival: string;
  };
}

export function AgentDashboard() {
  const { profile } = useAuth();
  const [recentSales, setRecentSales] = useState<SaleWithDetails[]>([]);
  const [stats, setStats] = useState({ todaySales: 0, todayRevenue: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.id) {
      fetchRecentSales();
      fetchStats();
    }
  }, [profile]);

  const fetchRecentSales = async () => {
    if (!profile?.id) return;

    try {
      const { data, error } = await supabase
        .from('sales')
        .select(`
          *,
          tickets!sales_ticket_id_fkey(
            client_name,
            routes!tickets_route_id_fkey(departure, arrival)
          )
        `)
        .eq('agent_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;

      const salesWithDetails: SaleWithDetails[] = (data || []).map((sale) => ({
        ...sale,
        ticket_info: {
          client_name: (sale.tickets as unknown as { client_name: string })?.client_name,
          route_departure: (sale.tickets as unknown as { routes: { departure: string } })?.routes?.departure || '',
          route_arrival: (sale.tickets as unknown as { routes: { arrival: string } })?.routes?.arrival || '',
        },
      }));

      setRecentSales(salesWithDetails);
    } catch (error) {
      console.error('Error fetching recent sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!profile?.id) return;

    try {
      const today = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('sales')
        .select('amount')
        .eq('agent_id', profile.id)
        .gte('created_at', today);

      if (error) throw error;

      const todaySales = data?.length || 0;
      const todayRevenue = data?.reduce((sum, sale) => sum + Number(sale.amount), 0) || 0;

      setStats({ todaySales, todayRevenue });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  return (
    <Layout sidebar={<Sidebar items={navItems} />}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">
            Bienvenue, {profile?.full_name}
          </h2>
          <p className="text-gray-600">Système de vente de billets ONATRA</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-gradient-to-br from-[#003C8F] to-[#0073CF] rounded-2xl p-6 text-white shadow-lg">
            <p className="text-blue-200 mb-2">Ventes Aujourd'hui</p>
            <p className="text-4xl font-bold">{stats.todaySales}</p>
          </div>

          <div className="bg-gradient-to-br from-[#F9A825] to-[#F57C00] rounded-2xl p-6 text-white shadow-lg">
            <p className="text-yellow-100 mb-2">Revenus Aujourd'hui</p>
            <p className="text-4xl font-bold">{stats.todayRevenue.toLocaleString('fr-FR')} FC</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-[#0D1B2A]">Ventes Récentes</h3>
            <a
              href="/agent/sell"
              className="flex items-center gap-2 px-4 py-2 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all shadow-md"
            >
              <Plus className="w-5 h-5" />
              Vendre un Billet
            </a>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Chargement...</p>
            </div>
          ) : recentSales.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Aucune vente récente</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentSales.map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <div>
                    <p className="font-medium text-[#0D1B2A]">{sale.ticket_info?.client_name}</p>
                    <p className="text-sm text-gray-600">
                      {sale.ticket_info?.route_departure} → {sale.ticket_info?.route_arrival}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(sale.created_at).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">{Number(sale.amount).toLocaleString('fr-FR')} FC</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
