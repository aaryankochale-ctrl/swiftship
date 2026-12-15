import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  ActivityItem,
  AppSettings,
  AuthSession,
  AuthUser,
  DatabaseState,
  NotificationItem,
  TableKey,
  ToastMessage,
} from '../types/courier';
import {
  INITIAL_ACTIVITIES,
  INITIAL_DATABASE,
  INITIAL_NOTIFICATIONS,
  INITIAL_SETTINGS,
} from '../data/seedData';

const STORAGE_KEYS = {
  DB: 'swiftship_db_v1',
  ACTIVITIES: 'swiftship_activities_v1',
  NOTIFICATIONS: 'swiftship_notifications_v1',
  SETTINGS: 'swiftship_settings_v1',
  AUTH: 'swiftship_auth_v1',
  USERS: 'swiftship_users_v1',
};

interface StoredAccount extends AuthUser {
  password: string;
  authProvider?: 'local' | 'google';
}

const DEFAULT_DEMO_ACCOUNTS: StoredAccount[] = [
  {
    name: INITIAL_SETTINGS.profile.name,
    email: INITIAL_SETTINGS.profile.email.toLowerCase(),
    phone: INITIAL_SETTINGS.profile.phone,
    role: INITIAL_SETTINGS.profile.role,
    password: 'SwiftShip@2026',
  },
];

function loadAuthSession(): AuthSession {
  try {
    const rawLocal = localStorage.getItem(STORAGE_KEYS.AUTH);
    if (rawLocal) return JSON.parse(rawLocal) as AuthSession;
    const rawSession = sessionStorage.getItem(STORAGE_KEYS.AUTH);
    if (rawSession) return JSON.parse(rawSession) as AuthSession;
  } catch {
    // Ignore storage errors
  }
  return { isAuthenticated: false, user: null, rememberMe: false };
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface AppContextValue {
  db: DatabaseState;
  activities: ActivityItem[];
  notifications: NotificationItem[];
  settings: AppSettings;
  toasts: ToastMessage[];
  auth: AuthSession;
  login: (params: { email: string; password: string; rememberMe: boolean }) => AuthResult;
  loginWithGoogle: (params: {
    sub: string;
    email: string;
    name: string;
    picture?: string;
    emailVerified: boolean;
    rememberMe?: boolean;
  }) => AuthResult;
  signup: (params: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => AuthResult;
  logout: () => void;
  addRecord: <K extends TableKey>(
    table: K,
    record: DatabaseState[K][number],
    activityTitle?: string
  ) => void;
  updateRecord: <K extends TableKey>(
    table: K,
    id: string,
    updated: DatabaseState[K][number],
    activityTitle?: string
  ) => void;
  deleteRecord: <K extends TableKey>(
    table: K,
    id: string,
    activityTitle?: string
  ) => void;
  updateSettings: (updater: (prev: AppSettings) => AppSettings) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  addToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  dismissToast: (id: string) => void;
  resetDatabase: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState>(() =>
    loadFromStorage(STORAGE_KEYS.DB, INITIAL_DATABASE)
  );
  const [activities, setActivities] = useState<ActivityItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.ACTIVITIES, INITIAL_ACTIVITIES)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS)
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadFromStorage(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS)
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [auth, setAuth] = useState<AuthSession>(() => loadAuthSession());

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }
  }, [db]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
    } catch {
      // Ignore
    }
  }, [activities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    } catch {
      // Ignore
    }
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore
    }
  }, [settings]);

  // Apply light/dark theme class to html root
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const logActivity = useCallback(
    (title: string, detail: string, category: ActivityItem['category']) => {
      const entry: ActivityItem = {
        id: `act-${Date.now()}`,
        title,
        detail,
        timestamp: 'Just now',
        category,
      };
      setActivities((prev) => [entry, ...prev.slice(0, 14)]);
    },
    []
  );

  const mapTableToCategory = (table: TableKey): ActivityItem['category'] => {
    if (table === 'couriers' || table === 'shipments' || table === 'routes') return 'courier';
    if (table === 'deliveries' || table === 'tracking' || table === 'deliveryStaff' || table === 'vehicles')
      return 'delivery';
    if (table === 'payments' || table === 'insurance') return 'payment';
    if (table === 'customers' || table === 'feedback') return 'customer';
    if (table === 'complaints') return 'complaint';
    return 'system';
  };

  const addRecord = useCallback(
    <K extends TableKey>(
      table: K,
      record: DatabaseState[K][number],
      activityTitle?: string
    ) => {
      setDb((prev) => ({
        ...prev,
        [table]: [record, ...prev[table]],
      }));
      const title = activityTitle || `Added ${record.id} to ${table}`;
      logActivity(title, `Record ${record.id} saved to database`, mapTableToCategory(table));
      addToast('Record Added', `${record.id} has been created successfully.`, 'success');
    },
    [addToast, logActivity]
  );

  const updateRecord = useCallback(
    <K extends TableKey>(
      table: K,
      id: string,
      updated: DatabaseState[K][number],
      activityTitle?: string
    ) => {
      setDb((prev) => ({
        ...prev,
        [table]: prev[table].map((item) => (item.id === id ? updated : item)),
      }));
      const title = activityTitle || `Updated ${id}`;
      logActivity(title, `Modified record ${id} in ${table}`, mapTableToCategory(table));
      addToast('Record Updated', `Changes to ${id} have been saved.`, 'success');
    },
    [addToast, logActivity]
  );

  const deleteRecord = useCallback(
    <K extends TableKey>(table: K, id: string, activityTitle?: string) => {
      setDb((prev) => ({
        ...prev,
        [table]: prev[table].filter((item) => item.id !== id),
      }));
      const title = activityTitle || `Deleted ${id}`;
      logActivity(title, `Removed record ${id} from ${table}`, mapTableToCategory(table));
      addToast('Record Deleted', `${id} has been permanently removed.`, 'info');
    },
    [addToast, logActivity]
  );

  const updateSettings = useCallback((updater: (prev: AppSettings) => AppSettings) => {
    setSettings((prev) => updater(prev));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const resetDatabase = useCallback(() => {
    setDb(INITIAL_DATABASE);
    setActivities(INITIAL_ACTIVITIES);
    setNotifications(INITIAL_NOTIFICATIONS);
    localStorage.setItem(STORAGE_KEYS.DB, JSON.stringify(INITIAL_DATABASE));
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(INITIAL_ACTIVITIES));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    addToast('Sample Data Restored', 'All 14 tables have been reset to default records.', 'success');
  }, [addToast]);

  const persistAuthSession = useCallback((session: AuthSession) => {
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH);
      sessionStorage.removeItem(STORAGE_KEYS.AUTH);
      if (session.isAuthenticated) {
        const target = session.rememberMe ? localStorage : sessionStorage;
        target.setItem(STORAGE_KEYS.AUTH, JSON.stringify(session));
      }
    } catch {
      // Ignore quota errors
    }
  }, []);

  const login = useCallback(
    ({
      email,
      password,
      rememberMe,
    }: {
      email: string;
      password: string;
      rememberMe: boolean;
    }): AuthResult => {
      const normalizedEmail = email.trim().toLowerCase();
      const accounts = loadFromStorage<StoredAccount[]>(STORAGE_KEYS.USERS, DEFAULT_DEMO_ACCOUNTS);
      const matched = accounts.find((acc) => acc.email.toLowerCase() === normalizedEmail);

      if (matched && matched.password !== password) {
        return {
          ok: false,
          error: 'Invalid credentials. Check your password or use the demo account.',
        };
      }

      const derivedName = matched
        ? matched.name
        : normalizedEmail
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (ch) => ch.toUpperCase());

      const user: AuthUser = matched
        ? {
            name: matched.name,
            email: matched.email,
            phone: matched.phone,
            role: matched.role,
          }
        : {
            name: derivedName || 'Fleet Operator',
            email: normalizedEmail,
            phone: settings.profile.phone,
            role: 'Operations Dispatcher',
          };

      const nextSession: AuthSession = {
        isAuthenticated: true,
        user,
        rememberMe,
      };
      setAuth(nextSession);
      persistAuthSession(nextSession);
      setSettings((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      }));
      addToast('Welcome Back', `Signed in to SwiftShip as ${user.name}.`, 'success');
      return { ok: true };
    },
    [addToast, persistAuthSession, settings.profile.phone]
  );

  const loginWithGoogle = useCallback(
    ({
      sub,
      email,
      name,
      picture,
      emailVerified,
      rememberMe = true,
    }: {
      sub: string;
      email: string;
      name: string;
      picture?: string;
      emailVerified: boolean;
      rememberMe?: boolean;
    }): AuthResult => {
      if (!emailVerified) {
        return {
          ok: false,
          error: 'Google account email must be verified before signing in.',
        };
      }
      const cleanSub = sub.trim();
      const normalizedEmail = email.trim().toLowerCase();
      if (!cleanSub || !normalizedEmail) {
        return {
          ok: false,
          error: 'Incomplete Google account profile returned.',
        };
      }

      const accounts = loadFromStorage<StoredAccount[]>(STORAGE_KEYS.USERS, DEFAULT_DEMO_ACCOUNTS);
      let matched = accounts.find((acc) => acc.googleSub && acc.googleSub === cleanSub);

      if (!matched) {
        const emailMatch = accounts.find((acc) => acc.email.toLowerCase() === normalizedEmail);
        if (emailMatch) {
          if (emailMatch.googleSub && emailMatch.googleSub !== cleanSub) {
            return {
              ok: false,
              error: 'This email is already linked to a different Google account.',
            };
          }
          // Link verified Google sub to existing local email account
          matched = {
            ...emailMatch,
            googleSub: cleanSub,
            name: emailMatch.name || name.trim(),
            avatarUrl: picture || emailMatch.avatarUrl,
          };
          const updatedAccounts = accounts.map((acc) =>
            acc.email.toLowerCase() === normalizedEmail ? matched! : acc
          );
          try {
            localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedAccounts));
          } catch {
            // Ignore quota errors
          }
        } else {
          matched = {
            name: name.trim() || 'SwiftShip Operator',
            email: normalizedEmail,
            phone: settings.profile.phone,
            role: 'Logistics Coordinator',
            password: '',
            googleSub: cleanSub,
            avatarUrl: picture,
            authProvider: 'google',
          };
          try {
            localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([...accounts, matched]));
          } catch {
            // Ignore quota errors
          }
        }
      } else if (picture && matched.avatarUrl !== picture) {
        matched = { ...matched, avatarUrl: picture };
        const updatedAccounts = accounts.map((acc) =>
          acc.googleSub === cleanSub ? matched! : acc
        );
        try {
          localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(updatedAccounts));
        } catch {
          // Ignore quota errors
        }
      }

      const user: AuthUser = {
        name: matched.name,
        email: matched.email,
        phone: matched.phone,
        role: matched.role,
        googleSub: matched.googleSub,
        avatarUrl: matched.avatarUrl,
      };

      const nextSession: AuthSession = {
        isAuthenticated: true,
        user,
        rememberMe,
      };
      setAuth(nextSession);
      persistAuthSession(nextSession);
      setSettings((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          name: user.name,
          email: user.email,
          phone: user.phone || prev.profile.phone,
          role: user.role,
          avatarUrl: user.avatarUrl || prev.profile.avatarUrl,
        },
      }));
      addToast('Google Sign-In Successful', `Signed in to SwiftShip as ${user.name}.`, 'success');
      return { ok: true };
    },
    [addToast, persistAuthSession, settings.profile.phone]
  );

  const signup = useCallback(
    ({
      fullName,
      email,
      phone,
      password,
    }: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
    }): AuthResult => {
      const normalizedEmail = email.trim().toLowerCase();
      const accounts = loadFromStorage<StoredAccount[]>(STORAGE_KEYS.USERS, DEFAULT_DEMO_ACCOUNTS);
      if (accounts.some((acc) => acc.email.toLowerCase() === normalizedEmail)) {
        return {
          ok: false,
          error: 'An account with this email is already registered. Please log in instead.',
        };
      }

      const newAccount: StoredAccount = {
        name: fullName.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        role: 'Logistics Coordinator',
        password,
      };

      const nextAccounts = [...accounts, newAccount];
      try {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(nextAccounts));
      } catch {
        // Ignore quota errors
      }

      const user: AuthUser = {
        name: newAccount.name,
        email: newAccount.email,
        phone: newAccount.phone,
        role: newAccount.role,
      };
      const nextSession: AuthSession = {
        isAuthenticated: true,
        user,
        rememberMe: true,
      };
      setAuth(nextSession);
      persistAuthSession(nextSession);
      setSettings((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      }));
      addToast('Account Created', `Your SwiftShip workspace is ready, ${user.name}.`, 'success');
      return { ok: true };
    },
    [addToast, persistAuthSession]
  );

  const logout = useCallback(() => {
    const emptySession: AuthSession = { isAuthenticated: false, user: null, rememberMe: false };
    setAuth(emptySession);
    persistAuthSession(emptySession);
    addToast('Signed Out', 'You have securely disconnected from SwiftShip.', 'info');
  }, [addToast, persistAuthSession]);

  return (
    <AppContext.Provider
      value={{
        db,
        activities,
        notifications,
        settings,
        toasts,
        auth,
        login,
        loginWithGoogle,
        signup,
        logout,
        addRecord,
        updateRecord,
        deleteRecord,
        updateSettings,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        addToast,
        dismissToast,
        resetDatabase,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
