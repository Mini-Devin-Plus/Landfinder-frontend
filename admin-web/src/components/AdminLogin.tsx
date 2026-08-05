import React, { useState } from 'react';

interface AdminUser {
  id: string;
  name: string;
  role: 'ADMIN' | 'SENIOR_ADMIN' | 'SUPER_ADMIN';
  email: string;
}

interface AdminLoginProps {
  onLogin: (admin: AdminUser) => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Mock admin users for demo
  const mockAdmins: AdminUser[] = [
    {
      id: 'admin_1',
      name: 'Super Admin',
      role: 'SUPER_ADMIN',
      email: 'superadmin@verifyhome.com'
    },
    {
      id: 'admin_2', 
      name: 'Senior Admin',
      role: 'SENIOR_ADMIN',
      email: 'senioradmin@verifyhome.com'
    },
    {
      id: 'admin_3',
      name: 'Basic Admin',
      role: 'ADMIN',
      email: 'admin@verifyhome.com'
    }
  ];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Mock authentication - in production, this would call a real auth service
      const admin = mockAdmins.find(a => a.email === email);
      
      if (admin && password === 'admin123') {
        onLogin(admin);
      } else {
        setError('Invalid credentials');
      }
    } catch (error) {
      setError('Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-portal">
      <div className="admin-header">
        <h1>VerifyHome Admin Portal</h1>
      </div>
      
      <div className="admin-content">
        <div className="admin-card" style={{ maxWidth: '400px', margin: '2rem auto' }}>
          <h2>Admin Login</h2>
          
          <form onSubmit={handleLogin}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                Email:
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px'
                }}
              />
            </div>
            
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem' }}>
                Password:
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px'
                }}
              />
            </div>
            
            {error && (
              <div style={{ color: '#dc3545', marginBottom: '1rem' }}>
                {error}
              </div>
            )}
            
            <button
              type="submit"
              disabled={loading}
              className="admin-button"
              style={{ width: '100%' }}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          
          <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
            <p><strong>Demo Credentials:</strong></p>
            <p>Email: superadmin@verifyhome.com</p>
            <p>Email: senioradmin@verifyhome.com</p>
            <p>Email: admin@verifyhome.com</p>
            <p>Password: admin123</p>
          </div>
        </div>
      </div>
    </div>
  );
};