import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Alert } from 'react-native';
import { useUser } from '../../context/UserContext';
import { AdminSecurityService } from '../../services/AdminSecurityService';
import { EnhancedOTPService } from '../../services/EnhancedOTPService';

interface UserData {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  verificationStatus: string;
  isActive: boolean;
  fraudRiskScore: number;
  lastActivity: Date;
}

export const AdminUserManagementScreen: React.FC = () => {
  const { user } = useUser();
  const [users, setUsers] = useState<UserData[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      // Mock data - replace with actual service
      const mockUsers: UserData[] = [
        {
          id: '1',
          name: 'John Doe',
          email: 'john@example.com',
          phone: '+2348012345678',
          role: 'Buyer',
          verificationStatus: 'Verified',
          isActive: true,
          fraudRiskScore: 0.2,
          lastActivity: new Date()
        },
        {
          id: '2',
          name: 'Jane Smith',
          email: 'jane@example.com',
          phone: '+2348087654321',
          role: 'Agent',
          verificationStatus: 'Pending',
          isActive: false,
          fraudRiskScore: 0.8,
          lastActivity: new Date(Date.now() - 86400000)
        }
      ];
      setUsers(mockUsers);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  };

  const suspendUser = async (userId: string, userName: string) => {
    Alert.prompt(
      'Suspend User',
      `Enter reason for suspending ${userName}:`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Suspend',
          onPress: async (reason) => {
            if (!reason?.trim()) return;
            
            try {
              // Request OTP for sensitive action
              const otpResult = await EnhancedOTPService.sendOTP(
                `admin_${user?.id}`,
                'admin_action',
                user?.phone || ''
              );

              if (!otpResult.success) {
                Alert.alert('Error', 'Failed to send OTP');
                return;
              }

              Alert.prompt(
                'Enter OTP',
                'Enter the OTP sent to your phone:',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Confirm',
                    onPress: async (otp) => {
                      if (!otp?.trim()) return;
                      
                      // Verify OTP and execute action
                      const sessionId = 'current_admin_session'; // Get from context
                      const verifyResult = await AdminSecurityService.verifySensitiveAction(
                        sessionId,
                        otp,
                        'suspend_user',
                        'users',
                        { ipAddress: '127.0.0.1', userAgent: 'mobile' }
                      );

                      if (verifyResult.success) {
                        // Update user status
                        setUsers(prev => prev.map(u => 
                          u.id === userId ? { ...u, isActive: false } : u
                        ));
                        Alert.alert('Success', `User ${userName} suspended`);
                      } else {
                        Alert.alert('Error', verifyResult.error);
                      }
                    }
                  }
                ]
              );
            } catch (error) {
              Alert.alert('Error', 'Failed to suspend user');
            }
          }
        }
      ]
    );
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = filterRole === 'ALL' || user.role === filterRole;
    return matchesSearch && matchesRole;
  });

  const getRiskColor = (score: number) => {
    if (score < 0.3) return '#28a745';
    if (score < 0.7) return '#ffc107';
    return '#dc3545';
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading users...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.controls}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search users..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
          {['ALL', 'Buyer', 'Seller', 'Agent', 'Tenant', 'Landlord'].map(role => (
            <TouchableOpacity
              key={role}
              style={[styles.filterButton, filterRole === role && styles.filterButtonActive]}
              onPress={() => setFilterRole(role)}
            >
              <Text style={[styles.filterText, filterRole === role && styles.filterTextActive]}>
                {role}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView style={styles.usersList}>
        {filteredUsers.map(userData => (
          <View key={userData.id} style={styles.userCard}>
            <View style={styles.userHeader}>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{userData.name}</Text>
                <Text style={styles.userEmail}>{userData.email}</Text>
                <Text style={styles.userPhone}>{userData.phone}</Text>
              </View>
              
              <View style={styles.userStatus}>
                <Text style={[styles.statusBadge, userData.isActive ? styles.activeBadge : styles.suspendedBadge]}>
                  {userData.isActive ? 'Active' : 'Suspended'}
                </Text>
                <Text style={styles.roleBadge}>{userData.role}</Text>
              </View>
            </View>

            <View style={styles.userDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Verification:</Text>
                <Text style={styles.detailValue}>{userData.verificationStatus}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Risk Score:</Text>
                <Text style={[styles.detailValue, { color: getRiskColor(userData.fraudRiskScore) }]}>
                  {(userData.fraudRiskScore * 100).toFixed(0)}%
                </Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Last Activity:</Text>
                <Text style={styles.detailValue}>
                  {userData.lastActivity.toLocaleDateString()}
                </Text>
              </View>
            </View>

            <View style={styles.userActions}>
              {userData.isActive ? (
                <TouchableOpacity
                  style={styles.suspendButton}
                  onPress={() => suspendUser(userData.id, userData.name)}
                >
                  <Text style={styles.suspendButtonText}>Suspend</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.activateButton}
                  onPress={() => {/* Implement activate */}}
                >
                  <Text style={styles.activateButtonText}>Activate</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity style={styles.viewButton}>
                <Text style={styles.viewButtonText}>View Details</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  controls: {
    padding: 16,
    backgroundColor: '#fff',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  filterContainer: {
    flexDirection: 'row',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    marginRight: 8,
  },
  filterButtonActive: {
    backgroundColor: '#dc3545',
  },
  filterText: {
    color: '#666',
    fontSize: 12,
  },
  filterTextActive: {
    color: '#fff',
  },
  usersList: {
    flex: 1,
    padding: 16,
  },
  userCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  userEmail: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  userPhone: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  userStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    fontSize: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  activeBadge: {
    backgroundColor: '#d4edda',
    color: '#155724',
  },
  suspendedBadge: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
  },
  roleBadge: {
    fontSize: 10,
    color: '#666',
    marginTop: 4,
  },
  userDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: '#666',
  },
  detailValue: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  userActions: {
    flexDirection: 'row',
    gap: 8,
  },
  suspendButton: {
    backgroundColor: '#dc3545',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  suspendButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  activateButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  activateButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  viewButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  viewButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#666',
  },
});