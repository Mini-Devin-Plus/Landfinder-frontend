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

export const AdminUserManagement: React.FC<AdminScreenProps> = ({ adminUser }) => {
  return (
    <div className="admin-card">
      <h2>User Management</h2>
      <p>Manage users, suspensions, and user activities.</p>
      <p><strong>Current Admin:</strong> {adminUser.name} ({adminUser.role})</p>
      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
        <p><strong>Available Features:</strong></p>
        <ul>
          <li>View all users</li>
          <li>Search and filter users</li>
          <li>Suspend/activate users (OTP required)</li>
          <li>View user activity logs</li>
          <li>Monitor fraud risk scores</li>
        </ul>
      </div>
    </div>
  );
};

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

export const AdminObservability: React.FC<AdminScreenProps> = ({ adminUser }) => {
  return (
    <div className="admin-card">
      <h2>System Observability</h2>
      <p>Monitor system health, metrics, and early warnings.</p>
      <p><strong>Current Admin:</strong> {adminUser.name} ({adminUser.role})</p>
      <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
        <p><strong>Available Features:</strong></p>
        <ul>
          <li>Real-time system health monitoring</li>
          <li>Authentication success rates</li>
          <li>Call quality metrics</li>
          <li>Payment provider health</li>
          <li>Fraud risk distribution</li>
          <li>Early warning alerts</li>
        </ul>
      </div>
    </div>
  );
};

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