import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Platform } from 'react-native';
import { User } from '@shared/types/database';
import { AuthService } from '@shared/services/AuthService';
import { UserService } from '@shared/services/UserService';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';

// Initialize platform-specific storage
const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();
AuthService.setStorage(storage);

interface UserContextType {
  user: User | null;
  loading: boolean;
  loginWithOTP: (sessionId: string, otp: string) => Promise<void>;
  signupWithOTP: (userData: Omit<User, 'id' | 'phoneVerified' | 'createdAt' | 'updatedAt'>, sessionId: string, otp: string) => Promise<void>;
  sendLoginOTP: (phoneNumber: string) => Promise<{ success: boolean; sessionId?: string; isNewUser?: boolean; error?: string }>;
  verifyLoginOTP: (sessionId: string, otp: string, userData?: Omit<User, 'id' | 'phone' | 'phoneVerified' | 'createdAt' | 'updatedAt'>) => Promise<{ success: boolean; user?: User; error?: string }>;
  logout: () => Promise<void>;
  sendSensitiveActionOTP: (purpose: 'escrow_confirmation' | 'admin_approval' | 'sensitive_action') => Promise<{ success: boolean; sessionId?: string; error?: string }>;
  verifySensitiveActionOTP: (sessionId: string, otp: string) => Promise<{ success: boolean; error?: string }>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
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
    const result = await verifyLoginOTP(sessionId, otp);
    if (!result.success) {
      throw new Error(result.error || 'Login failed');
    }
  };

  const signupWithOTP = async (
    userData: Omit<User, 'id' | 'phoneVerified' | 'createdAt' | 'updatedAt'>,
    sessionId: string,
    otp: string
  ) => {
    const result = await verifyLoginOTP(sessionId, otp, userData);
    if (!result.success) {
      throw new Error(result.error || 'Signup failed');
    }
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
    setLoading(true);
    try {
      const result = await AuthService.verifyLoginOTP(sessionId, otp, userData);
      if (result.success && result.user) {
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

  const sendSensitiveActionOTP = async (purpose: 'escrow_confirmation' | 'admin_approval' | 'sensitive_action') => {
    if (!user) return { success: false, error: 'User not authenticated' };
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
      verifySensitiveActionOTP,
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
