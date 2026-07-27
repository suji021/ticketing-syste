import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import SpecialistDashboard from './pages/SpecialistDashboard';
import SupervisorDashboard from './pages/SupervisorDashboard';
import AdminDashboard from './pages/AdminDashboard';

function RoleBasedRouter() {
  const { isAuthenticated, role } = useAuth();

  if (!isAuthenticated) {
    return <Login />;
  }

  const renderDashboardByRole = () => {
    switch (role) {
      case 'STUDENT':
        return <StudentDashboard />;
      case 'SPECIALIST':
        return <SpecialistDashboard />;
      case 'SUPERVISOR':
        return <SupervisorDashboard />;
      case 'ADMIN':
        return <AdminDashboard />;
      default:
        return <StudentDashboard />;
    }
  };

  return <Layout>{renderDashboardByRole()}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/*" element={<RoleBasedRouter />} />
          </Routes>
        </Router>
      </NotificationProvider>
    </AuthProvider>
  );
}
