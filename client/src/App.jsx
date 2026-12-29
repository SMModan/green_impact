import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth, homeFor } from './auth.jsx';
import PublicSite from './pages/PublicSite.jsx';
import AuthPages from './pages/AuthPages.jsx';
import Workspace from './pages/Workspace.jsx';
function Guard({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role) && user.role !== 'super_admin') return <Navigate to={homeFor(user.role)} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPages mode="login" />} />
      <Route path="/mfa" element={<Navigate to="/login" replace />} />
      <Route path="/forgot" element={<AuthPages mode="forgot" />} />
      <Route path="/forgot-password" element={<AuthPages mode="forgot" />} />
      <Route path="/admin/*" element={<Guard roles={['super_admin', 'platform_staff']}><Workspace portal="admin" /></Guard>} />
      <Route path="/app/*" element={<Guard roles={['org_admin', 'org_member']}><Workspace portal="org" /></Guard>} />
      <Route path="/provider/*" element={<Guard roles={['provider']}><Workspace portal="provider" /></Guard>} />
      <Route path="/partner/*" element={<Guard roles={['partner']}><Workspace portal="partner" /></Guard>} />
      <Route path="/volunteer/*" element={<Guard roles={['volunteer']}><Workspace portal="volunteer" /></Guard>} />
      <Route path="/beneficiary/*" element={<Guard roles={['beneficiary']}><Workspace portal="beneficiary" /></Guard>} />
      <Route path="/government/*" element={<Guard roles={['government']}><Workspace portal="government" /></Guard>} />
      <Route path="/*" element={<PublicSite />} />
    </Routes>
  );
}
