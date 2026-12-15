import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BetaUserService } from '@shared/services/BetaUserService';
import { EarlyWarningService } from '@shared/services/EarlyWarningService';

interface AdminUser {
  id: string;
  name: string;
  role: 'ADMIN' | 'SENIOR_ADMIN' | 'SUPER_ADMIN';
  email: string;
}

interface AdminDashboardProps {
  adminUser: AdminUser;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ adminUser }) => {
  const [systemHealth, setSystemHealth] = useState<any>(null);
  const [betaMetrics, setBetaMetrics] = useState<any>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = () => {
    try {
      const health = EarlyWarningService.getSystemHealthScore();
      const beta = BetaUserService.getBetaMetrics();
      
      setSystemHealth(health);
      setBetaMetrics(beta);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const adminMenuItems = [
    {
      title: 'System Observability',
      path: '/observability',
      icon: '📊',
      description: 'System metrics and monitoring',
      minRole: 'ADMIN'
    },
    {
      title: 'Beta Management',
      path: '/beta',
      icon: '🧪',
      description: 'Manage beta users and program',
      minRole: 'SENIOR_ADMIN'
    },
    {
      title: 'User Management',
      path: '/users',
      icon: '👥',
      description: 'Manage users, suspensions',
      minRole: 'ADMIN'
    },
    {
      title: 'Feature Control',
      path: '/features',
      icon: '⚙️',
      description: 'Feature flags, kill switches',
      minRole: 'SUPER_ADMIN'
    }
  ];

  const hasPermission = (minRole: string): boolean => {
    const roleHierarchy = { 'ADMIN': 1, 'SENIOR_ADMIN': 2, 'SUPER_ADMIN': 3 };
    const userLevel = roleHierarchy[adminUser.role] || 0;
    const requiredLevel = roleHierarchy[minRole as keyof typeof roleHierarchy] || 999;
    return userLevel >= requiredLevel;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return '#28a745';
      case 'warning': return '#ffc107';
      case 'critical': return '#dc3545';
      default: return '#6c757d';
    }
  };

  return (
    <div>
      <div className="admin-card">
        <h2>Welcome, {adminUser.name}</h2>
        <p>Role: <strong>{adminUser.role}</strong></p>
        <p>Landfinder Admin Portal - System Management Dashboard</p>
      </div>

      {systemHealth && (
        <div className="admin-card">
          <h3>System Health</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                fontSize: '2rem', 
                fontWeight: 'bold', 
                color: getStatusColor(systemHealth.status) 
              }}>
                {systemHealth.score}
              </div>
              <div>Health Score</div>
            </div>
            <div>
              <div style={{ 
                fontSize: '1.2rem', 
                fontWeight: 'bold', 
                color: getStatusColor(systemHealth.status) 
              }}>
                {systemHealth.status.toUpperCase()}
              </div>
              <div>{systemHealth.activeWarnings} active warnings</div>
              {systemHealth.criticalWarnings > 0 && (
                <div style={{ color: '#dc3545' }}>
                  {systemHealth.criticalWarnings} critical
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {betaMetrics && (
        <div className="admin-card">
          <h3>Beta Program Status</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
            <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{betaMetrics.activeUsers}</div>
              <div>Active Beta Users</div>
            </div>
            <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{betaMetrics.totalUsers}</div>
              <div>Total Invited</div>
            </div>
          </div>
        </div>
      )}

      <div className="admin-card">
        <h3>Admin Functions</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
          {adminMenuItems.map((item, index) => (
            <Link
              key={index}
              to={item.path}
              style={{
                textDecoration: 'none',
                color: 'inherit',
                opacity: hasPermission(item.minRole) ? 1 : 0.5,
                pointerEvents: hasPermission(item.minRole) ? 'auto' : 'none'
              }}
            >
              <div style={{
                padding: '1rem',
                border: '1px solid #ddd',
                borderRadius: '4px',
                backgroundColor: hasPermission(item.minRole) ? '#fff' : '#f8f9fa'
              }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{item.icon}</div>
                <div style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>{item.title}</div>
                <div style={{ fontSize: '0.9rem', color: '#666' }}>{item.description}</div>
                {!hasPermission(item.minRole) && (
                  <div style={{ fontSize: '0.8rem', color: '#dc3545', marginTop: '0.25rem' }}>
                    Requires {item.minRole}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
