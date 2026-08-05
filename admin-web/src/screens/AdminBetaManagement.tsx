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

export const AdminBetaManagement: React.FC<AdminScreenProps> = ({ adminUser }) => {
  if (adminUser.role === 'ADMIN') {
    return (
      <div className="admin-card">
        <h2>Access Denied</h2>
        <p>Beta Management requires SENIOR_ADMIN or SUPER_ADMIN role.</p>
      </div>
    );
  }

  return (
    <div className="admin-card">
      <h2>Beta Management</h2>
      <p>Manage beta users and program metrics.</p>
      <p><strong>Current Admin:</strong> {adminUser.name} ({adminUser.role})</p>
      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
        <p><strong>Available Features:</strong></p>
        <ul>
          <li>Invite new beta users</li>
          <li>Manage alpha/beta cohorts</li>
          <li>View beta program metrics</li>
          <li>Collect and analyze feedback</li>
          <li>Monitor beta user engagement</li>
        </ul>
      </div>
    </div>
  );
};