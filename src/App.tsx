import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import TodayPlanPage from './pages/TodayPlanPage';
import SubjectsPage from './pages/SubjectsPage';
import AiCoachPage from './pages/AiCoachPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/today" element={<TodayPlanPage />} />
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/ai-coach" element={<AiCoachPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/today" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
