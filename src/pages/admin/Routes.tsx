import { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { LayoutDashboard, Train, Route as RouteIcon, Users, DollarSign, Plus, Edit, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Route, RouteStatus, Train as TrainType } from '../../lib/database.types';

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/trains', icon: Train, label: 'Trains' },
  { to: '/admin/routes', icon: RouteIcon, label: 'Itinéraires' },
  { to: '/admin/agents', icon: Users, label: 'Agents' },
  { to: '/admin/sales', icon: DollarSign, label: 'Ventes' },
];

interface RouteWithTrain extends Route {
  train_name?: string;
}

export function Routes() {
  const [routes, setRoutes] = useState<RouteWithTrain[]>([]);
  const [trains, setTrains] = useState<TrainType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  const [formData, setFormData] = useState({
    train_id: '',
    departure: '',
    arrival: '',
    duration_minutes: 60,
    price_economy: 0,
    price_business: 0,
    departure_time: '08:00',
    status: 'active' as RouteStatus,
  });

  useEffect(() => {
    fetchRoutes();
    fetchTrains();
  }, []);

  const fetchRoutes = async () => {
    try {
      const { data, error } = await supabase
        .from('routes')
        .select('*, trains(name)')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const routesWithTrainName = (data || []).map(route => ({
        ...route,
        train_name: (route.trains as unknown as { name: string })?.name,
      }));

      setRoutes(routesWithTrainName);
    } catch (error) {
      console.error('Error fetching routes:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTrains = async () => {
    try {
      const { data, error } = await supabase
        .from('trains')
        .select('*')
        .eq('status', 'active')
        .order('name');

      if (error) throw error;
      setTrains(data || []);
    } catch (error) {
      console.error('Error fetching trains:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingRoute) {
        const { error } = await supabase
          .from('routes')
          .update(formData)
          .eq('id', editingRoute.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('routes').insert([formData]);

        if (error) throw error;
      }

      setShowModal(false);
      setEditingRoute(null);
      resetForm();
      fetchRoutes();
    } catch (error) {
      console.error('Error saving route:', error);
      alert('Erreur lors de l\'enregistrement de l\'itinéraire');
    }
  };

  const resetForm = () => {
    setFormData({
      train_id: '',
      departure: '',
      arrival: '',
      duration_minutes: 60,
      price_economy: 0,
      price_business: 0,
      departure_time: '08:00',
      status: 'active',
    });
  };

  const handleEdit = (route: Route) => {
    setEditingRoute(route);
    setFormData({
      train_id: route.train_id,
      departure: route.departure,
      arrival: route.arrival,
      duration_minutes: route.duration_minutes,
      price_economy: route.price_economy,
      price_business: route.price_business,
      departure_time: route.departure_time,
      status: route.status,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet itinéraire ?')) return;

    try {
      const { error } = await supabase.from('routes').delete().eq('id', id);

      if (error) throw error;
      fetchRoutes();
    } catch (error) {
      console.error('Error deleting route:', error);
      alert('Erreur lors de la suppression de l\'itinéraire');
    }
  };

  const statusColors: Record<RouteStatus, string> = {
    active: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-700',
  };

  const statusLabels: Record<RouteStatus, string> = {
    active: 'Actif',
    cancelled: 'Annulé',
  };

  return (
    <Layout sidebar={<Sidebar items={navItems} />}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">Gestion des Itinéraires</h2>
            <p className="text-gray-600">Gérer les trajets et horaires</p>
          </div>
          <button
            onClick={() => {
              setEditingRoute(null);
              resetForm();
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all shadow-md"
          >
            <Plus className="w-5 h-5" />
            Ajouter un Itinéraire
          </button>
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
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Train</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Départ</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Arrivée</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Durée</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Économique</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Affaires</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Horaire</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Statut</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-[#0D1B2A]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {routes.map((route) => (
                    <tr key={route.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-[#0D1B2A]">{route.train_name}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{route.departure}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{route.arrival}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{route.duration_minutes} min</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{route.price_economy} FC</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{route.price_business} FC</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{route.departure_time}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[route.status]}`}>
                          {statusLabels[route.status]}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => handleEdit(route)}
                          className="text-blue-600 hover:text-blue-800 p-2 hover:bg-blue-50 rounded-lg transition-all inline-flex items-center mr-2"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(route.id)}
                          className="text-red-600 hover:text-red-800 p-2 hover:bg-red-50 rounded-lg transition-all inline-flex items-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-[#0D1B2A] mb-6">
              {editingRoute ? 'Modifier l\'Itinéraire' : 'Nouvel Itinéraire'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Train</label>
                <select
                  value={formData.train_id}
                  onChange={(e) => setFormData({ ...formData, train_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  required
                >
                  <option value="">Sélectionner un train</option>
                  {trains.map((train) => (
                    <option key={train.id} value={train.id}>
                      {train.name} ({train.number})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Départ</label>
                  <input
                    type="text"
                    value={formData.departure}
                    onChange={(e) => setFormData({ ...formData, departure: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                    placeholder="Ex: Kinshasa"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Arrivée</label>
                  <input
                    type="text"
                    value={formData.arrival}
                    onChange={(e) => setFormData({ ...formData, arrival: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                    placeholder="Ex: Lubumbashi"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Durée (minutes)</label>
                  <input
                    type="number"
                    value={formData.duration_minutes}
                    onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Heure de départ</label>
                  <input
                    type="time"
                    value={formData.departure_time}
                    onChange={(e) => setFormData({ ...formData, departure_time: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Prix Économique (FC)</label>
                  <input
                    type="number"
                    value={formData.price_economy}
                    onChange={(e) => setFormData({ ...formData, price_economy: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Prix Affaires (FC)</label>
                  <input
                    type="number"
                    value={formData.price_business}
                    onChange={(e) => setFormData({ ...formData, price_business: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Statut</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as RouteStatus })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                >
                  <option value="active">Actif</option>
                  <option value="cancelled">Annulé</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingRoute(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all"
                >
                  {editingRoute ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
