import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Platform } from 'react-native';
import { User } from '@shared/types/database';
import { api } from '../services/api';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';
import { connectSocket, disconnectSocket } from '../services/chatService';
import { registerPushToken } from '../services/notificationService';
import { registerWebPush } from '../services/webPushService';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

interface UserContextType {
  user: User | null;
  loading: boolean;
  loginWithOTP: (sessionId: string, otp: string) => Promise<void>;
  signupWithOTP: (userData: Omit<User, 'id' | 'phoneVerified' | 'createdAt' | 'updatedAt'>, sessionId: string, otp: string) => Promise<void>;
  sendLoginOTP: (phoneNumber: string) => Promise<{ success: boolean; sessionId?: string; error?: string }>;
  logout: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { restoreSession(); }, []);

  const restoreSession = async () => {
    try {
      const token = await storage.getItem('sessionToken');
      if (token) {
        const data = await api.get<any>('/users/me', token);
        setUser(mapUser(data));
        connectSocket(token);
        registerPushToken(token);
        if (Platform.OS === 'web') registerWebPush(token);
      }
    } catch {
      await storage.removeItem('sessionToken');
    } finally {
      setLoading(false);
    }
  };

  const sendLoginOTP = async (phoneNumber: string) => {
    try {
      const data = await api.post<any>('/auth/send-otp', { phone: phoneNumber });
      return { success: true, sessionId: data.sessionId };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Failed to send OTP' };
    }
  };

  const loginWithOTP = async (sessionId: string, otp: string) => {
    setLoading(true);
    try {
      const data = await api.post<any>('/auth/verify-otp', { sessionId, otp });
      await storage.setItem('sessionToken', data.sessionToken);
      setUser(mapUser(data.user));
      connectSocket(data.sessionToken);
      registerPushToken(data.sessionToken);
      if (Platform.OS === 'web') registerWebPush(data.sessionToken);
    } finally {
      setLoading(false);
    }
  };

  const signupWithOTP = async (
    userData: Omit<User, 'id' | 'phoneVerified' | 'createdAt' | 'updatedAt'>,
    sessionId: string,
    otp: string
  ) => {
    setLoading(true);
    try {
      const data = await api.post<any>('/auth/verify-otp', {
        sessionId,
        otp,
        userData: { name: userData.name, email: userData.email, role: userData.role }
      });
      await storage.setItem('sessionToken', data.sessionToken);
      setUser(mapUser(data.user));
      connectSocket(data.sessionToken);
      registerPushToken(data.sessionToken);
      if (Platform.OS === 'web') registerWebPush(data.sessionToken);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (token) await api.post('/auth/logout', {}, token).catch(() => {});
      await storage.removeItem('sessionToken');
      disconnectSocket();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <UserContext.Provider value={{ user, loading, loginWithOTP, signupWithOTP, sendLoginOTP, logout }}>
      {children}
    </UserContext.Provider>
  );
}

function mapUser(data: any): User {
  return {
    id: data.id,
    name: data.name,
    phone: data.phone,
    email: data.email || '',
    role: data.role,
    phoneVerified: true,
    verificationStatus: data.verificationStatus || 'Pending',
    verificationTier: data.verificationTier || 'None',
    createdAt: new Date(),
    updatedAt: new Date()
  };
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) throw new Error('useUser must be used within a UserProvider');
  return context;
}
