import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { Ticket, History, ScanLine, ArrowLeft } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { Route, Train, TicketClass, PaymentMethod } from '../../lib/database.types';

const navItems = [
  { to: '/agent', icon: Ticket, label: 'Vente de Billets' },
  { to: '/agent/history', icon: History, label: 'Historique' },
  { to: '/agent/scanner', icon: ScanLine, label: 'Scanner QR' },
];

interface RouteWithTrain extends Route {
  train?: Train;
}

export function SellTicket() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<RouteWithTrain[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<RouteWithTrain | null>(null);
  const [loading, setLoading] = useState(false);
  const [showTicket, setShowTicket] = useState(false);
  const [generatedTicket, setGeneratedTicket] = useState<{ qr_code: string; ticket_id: string } | null>(null);

  const [formData, setFormData] = useState({
    route_id: '',
    client_name: '',
    client_phone: '',
    class: 'economy' as TicketClass,
    travel_date: new Date().toISOString().split('T')[0],
    payment_method: 'cash' as PaymentMethod,
  });

  useEffect(() => {
    fetchRoutes();
  }, []);

  const fetchRoutes = async () => {
    try {
      const { data, error } = await supabase
        .from('routes')
        .select('*, trains(*)')
        .eq('status', 'active')
        .order('departure');

      if (error) throw error;

      const routesWithTrains: RouteWithTrain[] = (data || []).map((route) => ({
        ...route,
        train: route.trains as unknown as Train,
      }));

      setRoutes(routesWithTrains);
    } catch (error) {
      console.error('Error fetching routes:', error);
    }
  };

  const handleRouteChange = (routeId: string) => {
    setFormData({ ...formData, route_id: routeId });
    const route = routes.find((r) => r.id === routeId);
    setSelectedRoute(route || null);
  };

  const generateSeatNumber = () => {
    const prefix = formData.class === 'economy' ? 'E' : 'B';
    const number = Math.floor(Math.random() * 50) + 1;
    return `${prefix}${number}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile?.id || !selectedRoute) return;

    setLoading(true);

    try {
      const seatNumber = generateSeatNumber();
      const qrCode = `ONATRA-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      const price = formData.class === 'economy' ? selectedRoute.price_economy : selectedRoute.price_business;

      const { data: ticketData, error: ticketError } = await supabase
        .from('tickets')
        .insert([
          {
            route_id: formData.route_id,
            client_name: formData.client_name,
            client_phone: formData.client_phone,
            class: formData.class,
            seat_number: seatNumber,
            price,
            qr_code: qrCode,
            status: 'valid',
            travel_date: formData.travel_date,
          },
        ])
        .select()
        .single();

      if (ticketError) throw ticketError;

      const { error: saleError } = await supabase.from('sales').insert([
        {
          agent_id: profile.id,
          ticket_id: ticketData.id,
          amount: price,
          payment_method: formData.payment_method,
        },
      ]);

      if (saleError) throw saleError;

      setGeneratedTicket({ qr_code: qrCode, ticket_id: ticketData.id });
      setShowTicket(true);
    } catch (error) {
      console.error('Error creating ticket:', error);
      alert('Erreur lors de la création du billet');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleNewTicket = () => {
    setShowTicket(false);
    setGeneratedTicket(null);
    setFormData({
      route_id: '',
      client_name: '',
      client_phone: '',
      class: 'economy',
      travel_date: new Date().toISOString().split('T')[0],
      payment_method: 'cash',
    });
    setSelectedRoute(null);
  };

  if (showTicket && generatedTicket && selectedRoute) {
    return (
      <Layout sidebar={<Sidebar items={navItems} />}>
        <div className="max-w-2xl mx-auto space-y-6">
          <button
            onClick={() => navigate('/agent')}
            className="flex items-center gap-2 text-gray-600 hover:text-[#0073CF] transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            Retour au Dashboard
          </button>

          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-200" id="ticket-print">
            <div className="text-center mb-6">
              <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">Billet Express</h2>
              <p className="text-[#0073CF] font-semibold">ONATRA S.A. - Congo</p>
            </div>

            <div className="border-t-2 border-b-2 border-dashed border-gray-300 py-6 mb-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Passager</p>
                  <p className="font-semibold text-[#0D1B2A]">{formData.client_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Téléphone</p>
                  <p className="font-semibold text-[#0D1B2A]">{formData.client_phone}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Départ</p>
                  <p className="font-semibold text-[#0D1B2A]">{selectedRoute.departure}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Arrivée</p>
                  <p className="font-semibold text-[#0D1B2A]">{selectedRoute.arrival}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Date de Voyage</p>
                  <p className="font-semibold text-[#0D1B2A]">
                    {new Date(formData.travel_date).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Heure de Départ</p>
                  <p className="font-semibold text-[#0D1B2A]">{selectedRoute.departure_time}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Classe</p>
                  <p className="font-semibold text-[#0D1B2A]">
                    {formData.class === 'economy' ? 'Économique' : 'Affaires'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Prix</p>
                  <p className="font-semibold text-green-600">
                    {(formData.class === 'economy'
                      ? selectedRoute.price_economy
                      : selectedRoute.price_business
                    ).toLocaleString('fr-FR')}{' '}
                    FC
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-center mb-6">
              <div className="p-4 bg-white border-4 border-[#0073CF] rounded-2xl">
                <QRCodeSVG value={generatedTicket.qr_code} size={200} />
              </div>
            </div>

            <p className="text-center text-sm text-gray-600">
              Code: <span className="font-mono font-semibold">{generatedTicket.qr_code}</span>
            </p>
          </div>

          <div className="flex gap-4">
            <button
              onClick={handlePrint}
              className="flex-1 px-6 py-3 bg-[#0073CF] hover:bg-[#003C8F] text-white font-semibold rounded-xl transition-all shadow-md"
            >
              Imprimer le Billet
            </button>
            <button
              onClick={handleNewTicket}
              className="flex-1 px-6 py-3 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all shadow-md"
            >
              Nouveau Billet
            </button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout sidebar={<Sidebar items={navItems} />}>
      <div className="max-w-2xl mx-auto space-y-6">
        <button
          onClick={() => navigate('/agent')}
          className="flex items-center gap-2 text-gray-600 hover:text-[#0073CF] transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Retour au Dashboard
        </button>

        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          <h2 className="text-2xl font-bold text-[#0D1B2A] mb-6">Vendre un Billet</h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Itinéraire</label>
              <select
                value={formData.route_id}
                onChange={(e) => handleRouteChange(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                required
              >
                <option value="">Sélectionner un itinéraire</option>
                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.departure} → {route.arrival} ({route.departure_time}) - {route.train?.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedRoute && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Prix Économique</p>
                    <p className="font-bold text-[#0073CF]">{selectedRoute.price_economy} FC</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Prix Affaires</p>
                    <p className="font-bold text-[#0073CF]">{selectedRoute.price_business} FC</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Nom du Client</label>
                <input
                  type="text"
                  value={formData.client_name}
                  onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Téléphone</label>
                <input
                  type="tel"
                  value={formData.client_phone}
                  onChange={(e) => setFormData({ ...formData, client_phone: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Classe</label>
                <select
                  value={formData.class}
                  onChange={(e) => setFormData({ ...formData, class: e.target.value as TicketClass })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                >
                  <option value="economy">Économique</option>
                  <option value="business">Affaires</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Date de Voyage</label>
                <input
                  type="date"
                  value={formData.travel_date}
                  onChange={(e) => setFormData({ ...formData, travel_date: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Méthode de Paiement</label>
              <select
                value={formData.payment_method}
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value as PaymentMethod })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
              >
                <option value="cash">Espèces</option>
                <option value="mobile_money">Mobile Money</option>
                <option value="card">Carte</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-6 py-4 bg-[#F9A825] hover:bg-[#F57C00] text-white font-bold text-lg rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Génération en cours...' : 'Générer le Billet'}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
