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