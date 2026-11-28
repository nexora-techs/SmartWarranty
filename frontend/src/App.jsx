import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { DashboardPage } from './pages/DashboardPage';
import { WarrantiesPage } from './pages/WarrantiesPage';
import { UploadDocumentPage } from './pages/UploadDocumentPage';
import { ServiceCentersPage } from './pages/ServiceCentersPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';

export const App = () => {
  return (
    <MainLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/warranties" element={<WarrantiesPage />} />
        <Route path="/upload" element={<UploadDocumentPage />} />
        <Route path="/service-centers" element={<ServiceCentersPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/settings" element={<SettingsPage />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </MainLayout>
  );
};
export default App;
