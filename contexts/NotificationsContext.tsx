import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getNotifications } from '../api/notifications';
import { useAuth } from './AuthContext';
import type { Notification } from '../types/api';
import { formatApiError } from '../api/errors';

type NotificationsContextType = {
  items: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setItems: React.Dispatch<React.SetStateAction<Notification[]>>;
};

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isLoggedIn) {
      setItems([]);
      setError(null);
      return;
    }
    try {
      setLoading(true);
      setItems(await getNotifications());
      setError(null);
    } catch (err) {
      setError(formatApiError(err, 'Nie udało się odświeżyć powiadomień.'));
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    void Promise.resolve().then(refresh);
    if (!isLoggedIn) return undefined;
    const timer = setInterval(() => {
      void refresh();
    }, 60_000);
    return () => clearInterval(timer);
  }, [isLoggedIn, refresh]);

  const unreadCount = useMemo(
    () => items.filter((item) => !item.read_at).length,
    [items]
  );

  const value = useMemo(
    () => ({ items, unreadCount, loading, error, refresh, setItems }),
    [items, unreadCount, loading, error, refresh]
  );

  return (
    <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
}
