import { useEffect, useState } from 'react';
import { Layout } from '../../components/Layout';
import { Sidebar } from '../../components/Sidebar';
import { LayoutDashboard, Train, Route, Users, DollarSign, Plus, Edit, UserX } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Profile, UserStatus } from '../../lib/database.types';

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/trains', icon: Train, label: 'Trains' },
  { to: '/admin/routes', icon: Route, label: 'Itinéraires' },
  { to: '/admin/agents', icon: Users, label: 'Agents' },
  { to: '/admin/sales', icon: DollarSign, label: 'Ventes' },
];

export function Agents() {
  const [agents, setAgents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
  });

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'agent')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setAgents(data || []);
    } catch (error) {
      console.error('Error fetching agents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });

      if (authError) throw authError;

      if (authData.user) {
        const { error: profileError } = await supabase.from('profiles').insert([
          {
            id: authData.user.id,
            email: formData.email,
            full_name: formData.full_name,
            role: 'agent',
            status: 'active',
          },
        ]);

        if (profileError) throw profileError;
      }

      setShowModal(false);
      setFormData({ email: '', password: '', full_name: '' });
      fetchAgents();
    } catch (error: unknown) {
      console.error('Error creating agent:', error);
      if (error instanceof Error) {
        alert(`Erreur lors de la création de l'agent: ${error.message}`);
      }
    }
  };

  const toggleStatus = async (agent: Profile) => {
    const newStatus: UserStatus = agent.status === 'active' ? 'suspended' : 'active';

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ status: newStatus })
        .eq('id', agent.id);

      if (error) throw error;
      fetchAgents();
    } catch (error) {
      console.error('Error updating agent status:', error);
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const deleteAgent = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet agent ?')) return;

    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id);

      if (error) throw error;
      fetchAgents();
    } catch (error) {
      console.error('Error deleting agent:', error);
      alert('Erreur lors de la suppression de l\'agent');
    }
  };

  const statusColors: Record<UserStatus, string> = {
    active: 'bg-green-100 text-green-700',
    suspended: 'bg-red-100 text-red-700',
  };

  const statusLabels: Record<UserStatus, string> = {
    active: 'Actif',
    suspended: 'Suspendu',
  };

  return (
    <Layout sidebar={<Sidebar items={navItems} />}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-[#0D1B2A] mb-2">Gestion des Agents</h2>
            <p className="text-gray-600">Gérer les agents de vente ONATRA</p>
          </div>
          <button
            onClick={() => {
              setFormData({ email: '', password: '', full_name: '' });
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all shadow-md"
          >
            <Plus className="w-5 h-5" />
            Ajouter un Agent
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
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Email</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Statut</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-[#0D1B2A]">Date de création</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-[#0D1B2A]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {agents.map((agent) => (
                  <tr key={agent.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-[#0D1B2A]">{agent.full_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{agent.email}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[agent.status]}`}>
                        {statusLabels[agent.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(agent.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => toggleStatus(agent)}
                        className="text-yellow-600 hover:text-yellow-800 p-2 hover:bg-yellow-50 rounded-lg transition-all inline-flex items-center mr-2"
                        title={agent.status === 'active' ? 'Suspendre' : 'Activer'}
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteAgent(agent.id)}
                        className="text-red-600 hover:text-red-800 p-2 hover:bg-red-50 rounded-lg transition-all inline-flex items-center"
                      >
                        <UserX className="w-4 h-4" />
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
            <h3 className="text-2xl font-bold text-[#0D1B2A] mb-6">Nouvel Agent</h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Nom complet</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0D1B2A] mb-2">Mot de passe</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#0073CF] focus:border-transparent"
                  minLength={6}
                  required
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-[#F9A825] hover:bg-[#F57C00] text-white font-semibold rounded-xl transition-all"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
