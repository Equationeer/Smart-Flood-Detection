import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DashboardProvider } from './context/DashboardContext';
import Layout from './components/layout/Layout';
import OverviewPage from './pages/OverviewPage';
import LiveMonitoringPage from './pages/LiveMonitoringPage';
import FloodAnalyticsPage from './pages/FloodAnalyticsPage';
import AlertManagementPage from './pages/AlertManagementPage';
import DeviceManagementPage from './pages/DeviceManagementPage';
import SystemSettingsPage from './pages/SystemSettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <DashboardProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/live" element={<LiveMonitoringPage />} />
            <Route path="/analytics" element={<FloodAnalyticsPage />} />
            <Route path="/alerts" element={<AlertManagementPage />} />
            <Route path="/devices" element={<DeviceManagementPage />} />
            <Route path="/settings" element={<SystemSettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </DashboardProvider>
    </BrowserRouter>
  );
}
