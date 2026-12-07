import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { updateCurrentUser } from '../api/auth';
import { useAuth } from './AuthContext';
import { setApiLanguage } from '../i18n/languageStore';
import { AppLanguage, translate } from '../i18n/translations';
import { AppCurrency } from '../utils/currency';
import {
  applyDocumentLanguage,
  CURRENCY_KEY,
  finishLocalePaint,
  LANGUAGE_KEY,
  readWebLocale,
  resolveLocale,
  writeWebLocale,
} from '../web-landing/locale';

type LocaleContextValue = {
  language: AppLanguage;
  currency: AppCurrency;
  t: (key: string, fallback?: string, vars?: Record<string, string | number>) => string;
  setLanguage: (language: AppLanguage) => Promise<void>;
  setCurrency: (currency: AppCurrency) => Promise<void>;
  setPreferences: (prefs: { language?: AppLanguage; currency?: AppCurrency }) => Promise<void>;
};

const LocaleContext = createContext<LocaleContextValue | undefined>(undefined);

async function readNative(key: string) {
  return AsyncStorage.getItem(key);
}

async function writeNative(key: string, value: string) {
  await AsyncStorage.setItem(key, value);
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoggedIn, updateUser } = useAuth();
  const [language, setLanguageState] = useState<AppLanguage>('pl');
  const [currency, setCurrencyState] = useState<AppCurrency>('PLN');
  const [ready, setReady] = useState(false);
  const ignoreServer = useRef(false);
  const writeTicket = useRef(0);
  const languageRef = useRef(language);
  const currencyRef = useRef(currency);
  languageRef.current = language;
  currencyRef.current = currency;

  useLayoutEffect(() => {
    if (Platform.OS === 'web') {
      const stored = readWebLocale();
      setLanguageState(stored.language);
      setCurrencyState(stored.currency);
        setApiLanguage(stored.language);
        applyDocumentLanguage(stored.language);
        finishLocalePaint();
        setReady(true);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      const [storedLang, storedCurrency] = await Promise.all([
        readNative(LANGUAGE_KEY),
        readNative(CURRENCY_KEY),
      ]);
      if (cancelled) return;
      if (storedLang === 'pl' || storedLang === 'en' || storedLang === 'de') {
        setLanguageState(storedLang);
        setApiLanguage(storedLang);
      }
      if (storedCurrency === 'PLN' || storedCurrency === 'EUR') {
        setCurrencyState(storedCurrency);
      }
      setReady(true);
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setApiLanguage(language);
    if (Platform.OS === 'web') {
      applyDocumentLanguage(language);
      finishLocalePaint();
    }
  }, [language]);

  useEffect(() => {
    if (!ready || !isLoggedIn || !user || ignoreServer.current) return;
    const next = resolveLocale({
      localLanguage: languageRef.current,
      localCurrency: currencyRef.current,
      serverLanguage: user.preferred_language,
      serverCurrency: user.preferred_currency,
      pending: false,
    });
    if (next.language === languageRef.current && next.currency === currencyRef.current) return;
    setLanguageState(next.language);
    setCurrencyState(next.currency);
    if (Platform.OS === 'web') {
      writeWebLocale(next);
    } else {
      void writeNative(LANGUAGE_KEY, next.language);
      void writeNative(CURRENCY_KEY, next.currency);
    }
  }, [isLoggedIn, ready, user?.id, user?.preferred_currency, user?.preferred_language]);

  const persist = useCallback(async (nextLanguage: AppLanguage, nextCurrency: AppCurrency) => {
    const ticket = ++writeTicket.current;
    ignoreServer.current = true;
    setLanguageState(nextLanguage);
    setCurrencyState(nextCurrency);
    setApiLanguage(nextLanguage);
    try {
      if (Platform.OS === 'web') {
        writeWebLocale({ language: nextLanguage, currency: nextCurrency });
        applyDocumentLanguage(nextLanguage);
      } else {
        await Promise.all([
          writeNative(LANGUAGE_KEY, nextLanguage),
          writeNative(CURRENCY_KEY, nextCurrency),
        ]);
      }
      if (isLoggedIn) {
        try {
          const updated = await updateCurrentUser({
            preferred_language: nextLanguage,
            preferred_currency: nextCurrency,
          });
          if (writeTicket.current !== ticket) return;
          await updateUser({
            preferred_language: updated.preferred_language,
            preferred_currency: updated.preferred_currency,
          });
        } catch {
          // Local prefs still apply if API is temporarily unavailable.
        }
      }
    } finally {
      if (writeTicket.current === ticket) ignoreServer.current = false;
    }
  }, [isLoggedIn, updateUser]);

  const setLanguage = useCallback(async (next: AppLanguage) => {
    await persist(next, currency);
  }, [currency, persist]);

  const setCurrency = useCallback(async (next: AppCurrency) => {
    await persist(language, next);
  }, [language, persist]);

  const setPreferences = useCallback(async (prefs: { language?: AppLanguage; currency?: AppCurrency }) => {
    await persist(prefs.language || language, prefs.currency || currency);
  }, [currency, language, persist]);

  const value = useMemo<LocaleContextValue>(() => ({
    language,
    currency,
    t: (key, fallback, vars) => translate(language, key, fallback, vars),
    setLanguage,
    setCurrency,
    setPreferences,
  }), [currency, language, setCurrency, setLanguage, setPreferences]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}
