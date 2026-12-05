import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
  getCurrentUser,
} from '../api/auth';
import { restoreSession } from '../api/client';
import { redactError } from '../utils/securityPolicy';
import { LoginResponse, RegisterRequest, User } from '../types/api';
import {
  clearUserProfile,
  forgetAccount,
  getSavedAccounts,
  getStoredUserProfile,
  getToken,
  rememberAccount,
  removeToken,
  saveToken,
  saveUserProfile,
  SavedAccount,
} from '../utils/storage';
import { formatApiError } from '../api/errors';
import { onSessionExpired } from '../utils/session';

type Credentials = { username: string; password: string };
type RegisterData = RegisterRequest;

type AuthContextType = {
  user: User | null;
  isLoggedIn: boolean;
  login: (credentials: Credentials, remember?: boolean) => Promise<User>;
  completeSocialLogin: (response: LoginResponse, remember?: boolean) => Promise<User>;
  savedAccounts: SavedAccount[];
  switchAccount: (accountId: string, password?: string) => Promise<void>;
  removeSavedAccount: (accountId: string) => Promise<void>;
  register: (data: RegisterData) => Promise<{ success: boolean; requiresVerification?: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>; // <--- DODANA DEKLARACJA
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPersistentSession, setIsPersistentSession] = useState(true);

  async function loadStoredUser() {
    try {
      const storedUserStr = await getStoredUserProfile();
      let accessToken = await getToken();
      if (!accessToken) accessToken = await restoreSession();

      if (storedUserStr && accessToken) {
        setUser(JSON.parse(storedUserStr));
        // Always revalidate against API so email_verified (and similar) stay fresh
        // after magic-link confirmation in another tab/session.
        try {
          const userData = await getCurrentUser();
          await saveUserProfile(userData, true);
          setUser(userData);
          const accounts = await getSavedAccounts();
          const existing = accounts.find((item) => item.id === String(userData.id));
          if (existing) {
            setSavedAccounts(
              await rememberAccount(userData, existing.accessToken, existing.refreshToken),
            );
          } else {
            setSavedAccounts(accounts);
          }
          return;
        } catch (refreshError) {
          console.error('Failed to refresh stored user from API:', redactError(refreshError));
        }
      }
      setSavedAccounts(await getSavedAccounts());
    } catch (error) {
      console.error('Failed to load stored user:', redactError(error));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadStoredUser);
  }, []);

  useEffect(() => {
    return onSessionExpired(() => {
      setUser(null);
      setIsPersistentSession(true);
    });
  }, []);

  useEffect(() => {
    if (!user) return;
    void import('../utils/push').then(({ syncPushTokenWithBackend }) => {
      void syncPushTokenWithBackend();
    });
  }, [user?.id]);

  const persistUser = async (userData: User, persist = isPersistentSession) => {
    await saveUserProfile(userData, persist);
  };

  const adoptSession = async (response: LoginResponse, shouldRemember: boolean) => {
    const userData = response.user;
    setIsPersistentSession(shouldRemember);
    await saveToken(response.access, response.refresh, shouldRemember);
    await persistUser(userData, shouldRemember);
    if (shouldRemember) {
      setSavedAccounts(await rememberAccount(userData, response.access, response.refresh));
    }
    setUser(userData);
    return userData;
  };

  const login = async (credentials: Credentials, shouldRemember = false) => {
    try {
      return await adoptSession(await apiLogin(credentials), shouldRemember);
    } catch (error: any) {
      console.error('Login error:', redactError(error));
      throw error;
    }
  };

  const completeSocialLogin = async (response: LoginResponse, shouldRemember = true) => {
    return adoptSession(response, shouldRemember);
  };

  const register = async (data: RegisterData): Promise<{ success: boolean; requiresVerification?: boolean; error?: string }> => {
    try {
      const response = await apiRegister(data);
      const userData = response.user;

      if (response.access && userData) {
        await saveToken(response.access, response.refresh);
        setIsPersistentSession(true);
        await persistUser(userData, true);
        setUser(userData);
        if (userData.id && userData.role !== 'business_owner' && userData.role !== 'staff') {
          await AsyncStorage.setItem(`@sessly_promo_prompt_${userData.id}`, '1');
        }
      }

      return { success: true, requiresVerification: !response.access };
    } catch (error: unknown) {
      return { success: false, error: formatApiError(error, 'Błąd rejestracji') };
    }
  };

  const logout = async () => {
    const accountId = user ? String(user.id) : null;
    try {
      await apiLogout();
    } finally {
      if (accountId) setSavedAccounts(await forgetAccount(accountId));
      await removeToken();
      await clearUserProfile();
      setUser(null);
    }
  };

  const switchAccount = async (accountId: string, password?: string) => {
    const account = savedAccounts.find((item) => item.id === accountId)
      || (await getSavedAccounts()).find((item) => item.id === accountId);
    if (!account) throw new Error('Nie znaleziono zapisanego konta.');
    if (Platform.OS === 'web') {
      if (!password) throw new Error('Podaj hasło, żeby przełączyć konto.');
      const username = account.user.username || account.user.email || '';
      await login({ username, password }, true);
      return;
    }
    if (!account.accessToken || !account.refreshToken) {
      throw new Error('Sesja wygasła. Zaloguj się ponownie.');
    }
    await saveToken(account.accessToken, account.refreshToken);
    setIsPersistentSession(true);
    await persistUser(account.user, true);
    setUser(account.user);
    try {
      const currentUser = await getCurrentUser();
      await persistUser(currentUser, true);
      setUser(currentUser);
    } catch {
      setSavedAccounts(await forgetAccount(accountId));
      throw new Error('Sesja wygasła. Zaloguj się ponownie.');
    }
  };

  const removeSavedAccount = async (accountId: string) => {
    setSavedAccounts(await forgetAccount(accountId));
  };

  const syncSavedAccountProfile = async (userData: User) => {
    const existing = savedAccounts.find((item) => item.id === String(userData.id));
    if (!existing) return;
    setSavedAccounts(
      await rememberAccount(userData, existing.accessToken, existing.refreshToken),
    );
  };

  const updateUser = async (userData: Partial<User>) => {
    if (!user) return;
    const updatedUser = { ...user, ...userData };
    await saveUserProfile(updatedUser, isPersistentSession);
    setUser(updatedUser);
    await syncSavedAccountProfile(updatedUser);
  };

  const refreshUser = async () => {
    try {
      const userData = await getCurrentUser();
      await saveUserProfile(userData, isPersistentSession);
      setUser(userData);
      await syncSavedAccountProfile(userData);
    } catch (error) {
      console.error('Failed to refresh user from API:', redactError(error));
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoggedIn: !!user, 
      login,
      completeSocialLogin,
      savedAccounts,
      switchAccount,
      removeSavedAccount,
      register, 
      logout, 
      updateUser, 
      refreshUser, // <--- PRZEKAZANA DO KONTEKSTU
      isLoading 
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};