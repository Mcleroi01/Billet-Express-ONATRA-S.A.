import { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { StatCard } from '../../components/StatCard';
import { LayoutDashboard, Train, Route, Users, DollarSign, Ticket } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/trains', icon: Train, label: 'Trains' },
  { to: '/admin/routes', icon: Route, label: 'Itinéraires' },
  { to: '/admin/agents', icon: Users, label: 'Agents' },
  { to: '/admin/sales', icon: DollarSign, label: 'Ventes' },
];

interface Stats {
  totalRevenue: number;
  ticketsSold: number;
  activeTrains: number;
  activeAgents: number;
}

export function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    totalRevenue: 0,
    ticketsSold: 0,
    activeTrains: 0,
    activeAgents: 0,
  });
  const [salesData, setSalesData] = useState<Array<{ date: string; amount: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    fetchSalesData();
  }, []);

  const fetchStats = async () => {
    try {
      const [salesResult, ticketsResult, trainsResult, agentsResult] = await Promise.all([
        supabase.from('sales').select('amount'),
        supabase.from('tickets').select('id', { count: 'exact' }),
        supabase.from('trains').select('id', { count: 'exact' }).eq('status', 'active'),
        supabase.from('profiles').select('id', { count: 'exact' }).eq('role', 'agent').eq('status', 'active'),
      ]);

      const totalRevenue = salesResult.data?.reduce((sum, sale) => sum + Number(sale.amount), 0) || 0;

      setStats({
        totalRevenue,
        ticketsSold: ticketsResult.count || 0,
        activeTrains: trainsResult.count || 0,
        activeAgents: agentsResult.count || 0,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSalesData = async () => {
    try {
      const { data } = await supabase
        .from('sales')
        .select('amount, created_at')
        .order('created_at', { ascending: true })
        .limit(30);

      if (data) {
        const groupedData = data.reduce((acc: Record<string, number>, sale) => {
          const date = new Date(sale.created_at).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' });
          acc[date] = (acc[date] || 0) + Number(sale.amount);
          return acc;
        }, {});

        setSalesData(
          Object.entries(groupedData).map(([date, amount]) => ({ date, amount }))
        );
      }
    } catch (error) {
      console.error('Error fetching sales data:', error);
    }
  };

  if (loading) {
    return (
      <Layout sidebar={<Sidebar items={navItems} />}>
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-600">Chargement...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout sidebar={<Sidebar items={navItems} />}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">Dashboard</h2>
          <p className="text-gray-600">Vue d'ensemble des activités ONATRA</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Revenus Totaux"
            value={`${stats.totalRevenue.toLocaleString('fr-FR')} FC`}
            icon={DollarSign}
            color="green"
          />
          <StatCard
            title="Billets Vendus"
            value={stats.ticketsSold}
            icon={Ticket}
            color="blue"
          />
          <StatCard
            title="Trains Actifs"
            value={stats.activeTrains}
            icon={Train}
            color="yellow"
          />
          <StatCard
            title="Agents Actifs"
            value={stats.activeAgents}
            icon={Users}
            color="blue"
          />
        </div>

        {salesData.length > 0 && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="text-xl font-bold text-[#0D1B2A] mb-6">Évolution des Ventes</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="date" stroke="#6B7280" />
                <YAxis stroke="#6B7280" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #E5E7EB',
                    borderRadius: '8px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#0073CF"
                  strokeWidth={3}
                  dot={{ fill: '#F9A825', r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Layout>
  );
}
