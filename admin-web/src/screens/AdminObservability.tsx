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