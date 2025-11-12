import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { AdminDashboard } from './pages/admin/Dashboard';
import { Trains } from './pages/admin/Trains';
import { Routes as RoutesPage } from './pages/admin/Routes';
import { Agents } from './pages/admin/Agents';
import { Sales } from './pages/admin/Sales';
import { AgentDashboard } from './pages/agent/AgentDashboard';
import { SellTicket } from './pages/agent/SellTicket';
import { AgentHistory } from './pages/agent/AgentHistory';
import { Scanner } from './pages/agent/Scanner';

function RootRedirect() {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#003C8F] to-[#0073CF]">
        <div className="text-white text-xl">Chargement...</div>
      </div>
    );
  }

  if (!profile) {
    return <Navigate to="/login" />;
  }

  return <Navigate to={profile.role === 'admin' ? '/admin' : '/agent'} />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/trains"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Trains />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/routes"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <RoutesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/agents"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Agents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sales"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Sales />
              </ProtectedRoute>
            }
          />

          <Route
            path="/agent"
            element={
              <ProtectedRoute allowedRoles={['agent']}>
                <AgentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agent/sell"
            element={
              <ProtectedRoute allowedRoles={['agent']}>
                <SellTicket />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agent/history"
            element={
              <ProtectedRoute allowedRoles={['agent']}>
                <AgentHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/agent/scanner"
            element={
              <ProtectedRoute allowedRoles={['agent']}>
                <Scanner />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
