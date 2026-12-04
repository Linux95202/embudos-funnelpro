import { Routes, Route } from 'react-router-dom';
import Dashboard from './pages/Dashboard.jsx';
import FunnelEditor from './pages/FunnelEditor.jsx';
import PublicFunnel from './pages/PublicFunnel.jsx';
import AdminGuard from './components/AdminGuard.jsx';

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <AdminGuard>
            <Dashboard />
          </AdminGuard>
        }
      />
      <Route
        path="/editor/:id"
        element={
          <AdminGuard>
            <FunnelEditor />
          </AdminGuard>
        }
      />
      <Route path="/f/:slug" element={<PublicFunnel />} />
    </Routes>
  );
}
