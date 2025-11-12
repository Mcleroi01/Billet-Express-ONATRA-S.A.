import { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { LayoutDashboard, Train, Route, Users, DollarSign, Plus, Edit, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Train as TrainType, TrainStatus } from '../../lib/database.types';

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/trains', icon: Train, label: 'Trains' },
  { to: '/admin/routes', icon: Route, label: 'Itinéraires' },
  { to: '/admin/agents', icon: Users, label: 'Agents' },
  { to: '/admin/sales', icon: DollarSign, label: 'Ventes' },
];

export function Trains() {
  const [trains, setTrains] = useState<TrainType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTrain, setEditingTrain] = useState<TrainType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    number: '',
    capacity: 100,
    status: 'active' as TrainStatus,
  });

  useEffect(() => {
    fetchTrains();
  }, []);

  const fetchTrains = async () => {
    try {
      const { data, error } = await supabase
        .from('trains')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTrains(data || []);
    } catch (error) {
      console.error('Error fetching trains:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingTrain) {
        const { error } = await supabase
          .from('trains')
          .update(formData)
          .eq('id', editingTrain.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from('trains').insert([formData]);

        if (error) throw error;
      }

      setShowModal(false);
      setEditingTrain(null);
      setFormData({ name: '', number: '', capacity: 100, status: 'active' });
      fetchTrains();
    } catch (error) {
      console.error('Error saving train:', error);
      alert('Erreur lors de l\'enregistrement du train');
    }
  };

  const handleEdit = (train: TrainType) => {
    setEditingTrain(train);
    setFormData({
      name: train.name,
      number: train.number,
      capacity: train.capacity,
      status: train.status,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce train ?')) return;

    try {
      const { error } = await supabase.from('trains').delete().eq('id', id);

      if (error) throw error;
      fetchTrains();
    } catch (error) {
      console.error('Error deleting train:', error);
      alert('Erreur lors de la suppression du train');
    }
  };

  const statusColors: Record<TrainStatus, string> = {
    active: 'bg-green-100 text-green-700',
    maintenance: 'bg-yellow-100 text-yellow-700',
    inactive: 'bg-red-100 text-red-700',
  };

  const statusLabels: Record<TrainStatus, string> = {
    active: 'Actif',
    maintenance: 'Maintenance',
    inactive: 'Inactif',
  };

  return (
    <Layout sidebar={<Sidebar items={navItems} />}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">Gestion des Trains</h2>
            <p className="text-gray-600">Gérer la flotte de trains ONATRA</p>
          </div>
          <button
            onClick={() => {
              setEditingTrain(null);
              setFormData({ name: '', number: '', capacity: 100, status: 'active' });
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all shadow-md"
          >
            <Plus className="w-5 h-5" />
            Ajouter un Train
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Chargement...</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Nom</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Numéro</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Capacité</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Statut</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-[#0D1B2A]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {trains.map((train) => (
                  <tr key={train.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-[#0D1B2A]">{train.name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{train.number}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{train.capacity} places</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[train.status]}`}>
                        {statusLabels[train.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleEdit(train)}
                        className="text-blue-600 hover:text-blue-800 p-2 hover:bg-blue-50 rounded-lg transition-all inline-flex items-center mr-2"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(train.id)}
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
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full">
            <h3 className="text-2xl font-bold text-[#0D1B2A] mb-6">
              {editingTrain ? 'Modifier le Train' : 'Nouveau Train'}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Nom</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Numéro</label>
                <input
                  type="text"
                  value={formData.number}
                  onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Capacité</label>
                <input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Statut</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as TrainStatus })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                >
                  <option value="active">Actif</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="inactive">Inactif</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingTrain(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all"
                >
                  {editingTrain ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
