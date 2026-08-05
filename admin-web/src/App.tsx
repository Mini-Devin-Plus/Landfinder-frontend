import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AdminLogin } from './components/AdminLogin';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminUserManagement } from './screens/AdminUserManagement';
import { AdminBetaManagement } from './screens/AdminBetaManagement';
import { AdminObservability } from './screens/AdminObservability';
import { AdminFeatureControl } from './screens/AdminFeatureControl';
import { FeatureFlagService } from '@shared/services/FeatureFlagService';
import { ObservabilityService } from '@shared/services/ObservabilityService';
import { BetaUserService } from '@shared/services/BetaUserService';

// Initialize services
FeatureFlagService.initialize('prod');
ObservabilityService.initialize();
BetaUserService.initialize();

interface AdminUser {
  id: string;
  name: string;
  role: 'ADMIN' | 'SENIOR_ADMIN' | 'SUPER_ADMIN';
  email: string;
}

function App() {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing admin session
    const savedAdmin = localStorage.getItem('adminUser');
    if (savedAdmin) {
      try {
        setAdminUser(JSON.parse(savedAdmin));
      } catch (error) {
        localStorage.removeItem('adminUser');
      }
    }
    setLoading(false);
  }, []);

  const handleAdminLogin = (admin: AdminUser) => {
    setAdminUser(admin);
    localStorage.setItem('adminUser', JSON.stringify(admin));
  };

  const handleAdminLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('adminUser');
  };

  if (loading) {
    return (
      <div className="admin-portal">
        <div className="admin-header">
          <h1>VerifyHome Admin Portal</h1>
        </div>
        <div className="admin-content">
          <div className="admin-card">
            <p>Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return <AdminLogin onLogin={handleAdminLogin} />;
  }

  return (
    <Router>
      <div className="admin-portal">
        <div className="admin-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h1>VerifyHome Admin Portal</h1>
            <div>
              <span style={{ marginRight: '1rem' }}>
                Welcome, {adminUser.name} ({adminUser.role})
              </span>
              <button className="admin-button" onClick={handleAdminLogout}>
                Logout
              </button>
            </div>
          </div>
        </div>
        
        <div className="admin-content">
          <Routes>
            <Route path="/" element={<AdminDashboard adminUser={adminUser} />} />
            <Route path="/users" element={<AdminUserManagement adminUser={adminUser} />} />
            <Route path="/beta" element={<AdminBetaManagement adminUser={adminUser} />} />
            <Route path="/observability" element={<AdminObservability adminUser={adminUser} />} />
            <Route path="/features" element={<AdminFeatureControl adminUser={adminUser} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;