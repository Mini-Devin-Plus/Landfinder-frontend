import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@shared/types/database';
import { AuthService } from '@shared/services/AuthService';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { Platform } from 'react-native';

// Initialize storage based on platform
const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();
AuthService.setStorage(storage);
import { UserService } from '@shared/services/UserService';

interface UserContextType {
  user: User | null;
  loading: boolean;
  // OTP-based authentication methods
  loginWithOTP: (sessionId: string, otp: string) => Promise<void>;
  signupWithOTP: (userData: Omit<User, 'id' | 'phoneVerified' | 'createdAt' | 'updatedAt'>, sessionId: string, otp: string) => Promise<void>;
  sendLoginOTP: (phoneNumber: string) => Promise<{ success: boolean; sessionId?: string; isNewUser?: boolean; error?: string }>;
  verifyLoginOTP: (sessionId: string, otp: string, userData?: Omit<User, 'id' | 'phone' | 'phoneVerified' | 'createdAt' | 'updatedAt'>) => Promise<{ success: boolean; user?: User; error?: string }>;
  logout: () => Promise<void>;
  // Sensitive action OTP methods
  sendSensitiveActionOTP: (purpose: 'escrow_confirmation' | 'admin_approval' | 'sensitive_action') => Promise<{ success: boolean; sessionId?: string; error?: string }>;
  verifySensitiveActionOTP: (sessionId: string, otp: string) => Promise<{ success: boolean; error?: string }>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

interface UserProviderProps {
  children: ReactNode;
}

export function UserProvider({ children }: UserProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const userId = await AuthService.getCurrentUserId();
      if (userId) {
        const userData = await UserService.getUserById(userId);
        if (userData && userData.phoneVerified) {
          setUser(userData);
        } else {
          // User not phone verified, logout
          await AuthService.logout();
        }
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
    } finally {
      setLoading(false);
    }
  };

  const loginWithOTP = async (sessionId: string, otp: string) => {
    console.log(`[USER CONTEXT DEBUG] loginWithOTP called with sessionId: ${sessionId}, otp: ${otp}`);
    const result = await verifyLoginOTP(sessionId, otp);
    console.log(`[USER CONTEXT DEBUG] verifyLoginOTP result:`, result);
    if (!result.success) {
      console.log(`[USER CONTEXT DEBUG] Login failed:`, result.error);
      throw new Error(result.error || 'Login failed');
    }
    console.log(`[USER CONTEXT DEBUG] Login successful`);
  };

  const signupWithOTP = async (
    userData: Omit<User, 'id' | 'phoneVerified' | 'createdAt' | 'updatedAt'>, 
    sessionId: string, 
    otp: string
  ) => {
    console.log(`[USER CONTEXT DEBUG] signupWithOTP called with sessionId: ${sessionId}, otp: ${otp}`);
    console.log(`[USER CONTEXT DEBUG] userData:`, userData);
    const result = await verifyLoginOTP(sessionId, otp, userData);
    console.log(`[USER CONTEXT DEBUG] verifyLoginOTP result for signup:`, result);
    if (!result.success) {
      console.log(`[USER CONTEXT DEBUG] Signup failed:`, result.error);
      throw new Error(result.error || 'Signup failed');
    }
    console.log(`[USER CONTEXT DEBUG] Signup successful`);
  };

  const sendLoginOTP = async (phoneNumber: string) => {
    setLoading(true);
    try {
      return await AuthService.sendLoginOTP(phoneNumber);
    } finally {
      setLoading(false);
    }
  };

  const verifyLoginOTP = async (
    sessionId: string, 
    otp: string, 
    userData?: Omit<User, 'id' | 'phone' | 'phoneVerified' | 'createdAt' | 'updatedAt'>
  ) => {
    console.log(`[USER CONTEXT DEBUG] verifyLoginOTP called with sessionId: ${sessionId}, otp: ${otp}`);
    setLoading(true);
    try {
      const result = await AuthService.verifyLoginOTP(sessionId, otp, userData);
      console.log(`[USER CONTEXT DEBUG] AuthService.verifyLoginOTP result:`, result);
      if (result.success && result.user) {
        console.log(`[USER CONTEXT DEBUG] Setting user:`, result.user.id);
        setUser(result.user);
      }
      return result;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await AuthService.logout();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // TEMPORARY: Create admin user for testing
  const createAdminUser = () => {
    const adminUser: User = {
      id: 'admin_test_123',
      name: 'Admin User',
      email: 'admin@verifyhome.com',
      phone: '+2348012345678',
      role: 'SUPER_ADMIN', // Change to 'ADMIN' or 'SENIOR_ADMIN' to test different levels
      verificationStatus: 'Verified',
      phoneVerified: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    setUser(adminUser);
  };

  const sendSensitiveActionOTP = async (purpose: 'escrow_confirmation' | 'admin_approval' | 'sensitive_action') => {
    if (!user) {
      return { success: false, error: 'User not authenticated' };
    }
    
    return await AuthService.sendSensitiveActionOTP(user.phone, purpose);
  };

  const verifySensitiveActionOTP = async (sessionId: string, otp: string) => {
    return await AuthService.verifySensitiveActionOTP(sessionId, otp);
  };

  return (
    <UserContext.Provider value={{
      user,
      loading,
      loginWithOTP,
      signupWithOTP,
      sendLoginOTP,
      verifyLoginOTP,
      logout,
      sendSensitiveActionOTP,
      verifySensitiveActionOTP
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}