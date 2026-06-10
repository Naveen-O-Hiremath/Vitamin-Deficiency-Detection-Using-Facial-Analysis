import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { AnalysisPage } from '@/pages/AnalysisPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { HistoryPage, ReportDetailPage } from '@/pages/HistoryPage';
import { LoginPage } from '@/pages/LoginPage';
import { PatientsPage, SettingsPage } from '@/pages/SettingsPage';
import { isAuthenticated } from '@/lib/api';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function ReportRoute() {
  const { id } = useParams();
  if (!id) return <Navigate to="/history" />;
  return <ReportDetailPage id={id} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/analysis" element={<AnalysisPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<ReportRoute />} />
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
