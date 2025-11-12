import { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { LayoutDashboard, Train, Route, Users, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Sale } from '../../lib/database.types';

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/trains', icon: Train, label: 'Trains' },
  { to: '/admin/routes', icon: Route, label: 'Itinéraires' },
  { to: '/admin/agents', icon: Users, label: 'Agents' },
  { to: '/admin/sales', icon: DollarSign, label: 'Ventes' },
];

interface SaleWithDetails extends Sale {
  agent_name?: string;
  ticket_info?: {
    client_name: string;
    route_departure: string;
    route_arrival: string;
  };
}

export function Sales() {
  const [sales, setSales] = useState<SaleWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);

  useEffect(() => {
    fetchSales();
  }, []);

  const fetchSales = async () => {
    try {
      const { data, error } = await supabase
        .from('sales')
        .select(`
          *,
          profiles!sales_agent_id_fkey(full_name),
          tickets!sales_ticket_id_fkey(
            client_name,
            routes!tickets_route_id_fkey(departure, arrival)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const salesWithDetails: SaleWithDetails[] = (data || []).map((sale) => ({
        ...sale,
        agent_name: (sale.profiles as unknown as { full_name: string })?.full_name,
        ticket_info: {
          client_name: (sale.tickets as unknown as { client_name: string })?.client_name,
          route_departure: (sale.tickets as unknown as { routes: { departure: string } })?.routes?.departure || '',
          route_arrival: (sale.tickets as unknown as { routes: { arrival: string } })?.routes?.arrival || '',
        },
      }));

      setSales(salesWithDetails);

      const total = salesWithDetails.reduce((sum, sale) => sum + Number(sale.amount), 0);
      setTotalRevenue(total);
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
          <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">Historique des Ventes</h2>
          <p className="text-gray-600">Toutes les transactions effectuées</p>
        </div>

        <div className="bg-gradient-to-r from-[#003C8F] to-[#0073CF] rounded-2xl p-6 text-white shadow-lg">
          <p className="text-blue-200 mb-2">Revenus Totaux</p>
          <p className="text-4xl font-bold">{totalRevenue.toLocaleString('fr-FR')} FC</p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Chargement...</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Date</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Agent</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Client</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Trajet</th>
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
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-[#0D1B2A]">{sale.agent_name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{sale.ticket_info?.client_name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {sale.ticket_info?.route_departure} → {sale.ticket_info?.route_arrival}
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
