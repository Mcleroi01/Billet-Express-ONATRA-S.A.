import { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { Ticket, History, ScanLine } from 'lucide-react';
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
    client_phone: string;
    route_departure: string;
    route_arrival: string;
    class: string;
  };
}

export function AgentHistory() {
  const { profile } = useAuth();
  const [sales, setSales] = useState<SaleWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalSales: 0, totalRevenue: 0 });

  useEffect(() => {
    if (profile?.id) {
      fetchSales();
    }
  }, [profile]);

  const fetchSales = async () => {
    if (!profile?.id) return;

    try {
      const { data, error } = await supabase
        .from('sales')
        .select(`
          *,
          tickets!sales_ticket_id_fkey(
            client_name,
            client_phone,
            class,
            routes!tickets_route_id_fkey(departure, arrival)
          )
        `)
        .eq('agent_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const salesWithDetails: SaleWithDetails[] = (data || []).map((sale) => ({
        ...sale,
        ticket_info: {
          client_name: (sale.tickets as unknown as { client_name: string })?.client_name,
          client_phone: (sale.tickets as unknown as { client_phone: string })?.client_phone,
          class: (sale.tickets as unknown as { class: string })?.class,
          route_departure: (sale.tickets as unknown as { routes: { departure: string } })?.routes?.departure || '',
          route_arrival: (sale.tickets as unknown as { routes: { arrival: string } })?.routes?.arrival || '',
        },
      }));

      setSales(salesWithDetails);

      const totalSales = salesWithDetails.length;
      const totalRevenue = salesWithDetails.reduce((sum, sale) => sum + Number(sale.amount), 0);

      setStats({ totalSales, totalRevenue });
    } catch (error) {
      console.error('Error fetching sales:', error);
    } finally {
      setLoading(false);
    }
  };

  const paymentMethodLabels = {
    cash: 'Espèces',
    mobile_money: 'Mobile Money',
    card: 'Carte',
  };

  return (
    <Layout sidebar={<Sidebar items={navItems} />}>
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">Mon Historique</h2>
          <p className="text-gray-600">Toutes vos ventes de billets</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-gray-600 mb-2">Total des Ventes</p>
            <p className="text-4xl font-bold text-[#0D1B2A]">{stats.totalSales}</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-gray-600 mb-2">Revenus Générés</p>
            <p className="text-4xl font-bold text-green-600">{stats.totalRevenue.toLocaleString('fr-FR')} FC</p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Chargement...</p>
          </div>
        ) : sales.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
            <p className="text-gray-600">Aucune vente enregistrée</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Date</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Client</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Téléphone</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Trajet</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Classe</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Montant</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Paiement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(sale.created_at).toLocaleDateString('fr-FR', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-[#0D1B2A]">
                        {sale.ticket_info?.client_name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{sale.ticket_info?.client_phone}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {sale.ticket_info?.route_departure} → {sale.ticket_info?.route_arrival}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {sale.ticket_info?.class === 'economy' ? 'Économique' : 'Affaires'}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-green-600">
                        {Number(sale.amount).toLocaleString('fr-FR')} FC
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
                          {paymentMethodLabels[sale.payment_method]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
