import React from 'react';

interface AdminUser {
  id: string;
  name: string;
  role: 'ADMIN' | 'SENIOR_ADMIN' | 'SUPER_ADMIN';
  email: string;
}

interface AdminScreenProps {
  adminUser: AdminUser;
}

export const AdminFeatureControl: React.FC<AdminScreenProps> = ({ adminUser }) => {
  if (adminUser.role !== 'SUPER_ADMIN') {
    return (
      <div className="admin-card">
        <h2>Access Denied</h2>
        <p>Feature Control requires SUPER_ADMIN role.</p>
      </div>
    );
  }

  return (
    <div className="admin-card">
      <h2>Feature Control</h2>
      <p>Manage feature flags and emergency kill switches.</p>
      <p><strong>Current Admin:</strong> {adminUser.name} ({adminUser.role})</p>
      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#fff3cd', borderRadius: '4px', border: '1px solid #ffc107' }}>
        <p><strong>⚠️ Critical System Controls:</strong></p>
        <ul>
          <li>Feature flag toggles (OTP required)</li>
          <li>Emergency kill switches</li>
          <li>Global system shutdown</li>
          <li>Payment provider switching</li>
          <li>Beta program controls</li>
        </ul>
        <p><em>All actions require OTP verification and are fully audited.</em></p>
      </div>
    </div>
  );
};