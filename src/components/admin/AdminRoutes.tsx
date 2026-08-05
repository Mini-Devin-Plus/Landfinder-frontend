import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AdminDashboard } from './AdminDashboard';
import { useUser } from '../../context/UserContext';

export const AdminRoutes: React.FC = () => {
  const { user } = useUser();

  // Only allow admin users to access admin routes
  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return (
    <Routes>
      <Route path="/dashboard" element={<AdminDashboard />} />
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
    </Routes>
  );
};

// Admin navigation component
export const AdminNavigation: React.FC = () => {
  return (
    <nav className="admin-navigation">
      <div className="nav-brand">
        <h2>VerifyHome Admin</h2>
      </div>
      <div className="nav-links">
        <a href="/admin/dashboard" className="nav-link active">
          📊 Deal Dashboard
        </a>
        <div className="nav-info">
          📖 Read-Only Mode
        </div>
      </div>
    </nav>
  );
};