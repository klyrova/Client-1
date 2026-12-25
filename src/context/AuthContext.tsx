import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { ProfileRole } from '../lib/database.types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useToast } from './ToastContext';

export const INACTIVE_ACCOUNT_MESSAGE =
  'Your account is currently inactive. Please contact an administrator to restore access.';

interface ProfileStatus {
  role: ProfileRole | null;
  isActive: boolean;
  fullName: string;
  phone: string;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  role: ProfileRole | null;
  fullName: string;
  phone: string;
  isAdmin: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  authMessage: string | null;
  clearAuthMessage: () => void;
  setAuthMessage: (message: string | null) => void;
  signOut: () => Promise<boolean>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export async function fetchProfileStatus(userId: string): Promise<ProfileStatus> {
  if (!supabase) {
    return { role: null, isActive: true, fullName: '', phone: '' };
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) {
    return { role: null, isActive: true, fullName: '', phone: '' };
  }

  const row = data as Record<string, unknown>;
  const role = typeof row.role === 'string' ? row.role : null;
  const isActive = row.is_active === false ? false : true;
  const fullName =
    typeof row.full_name === 'string'
      ? row.full_name
      : typeof row.name === 'string'
        ? row.name
        : '';
  const phone = typeof row.phone === 'string' ? row.phone : '';

  return { role, isActive, fullName, phone };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<ProfileRole | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  const fetchSeqRef = useRef(0);

  const loadProfileForSession = useCallback(async (nextSession: Session | null) => {
    const seq = ++fetchSeqRef.current;
    if (!nextSession?.user) {
      setRole(null);
      setFullName('');
      setPhone('');
      return;
    }

    const status = await fetchProfileStatus(nextSession.user.id);
    if (seq !== fetchSeqRef.current) return;

    if (!status.isActive && supabase) {
      await supabase.auth.signOut();
      if (seq !== fetchSeqRef.current) return;
      setSession(null);
      setRole(null);
      setFullName('');
      setPhone('');
      setAuthMessage(INACTIVE_ACCOUNT_MESSAGE);
      return;
    }

    setRole(status.role);
    setFullName(status.fullName);
    setPhone(status.phone);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!isMounted) return;
        setSession(data.session);
        await loadProfileForSession(data.session);
        if (isMounted) setIsLoading(false);
      })
      .catch(() => {
        if (isMounted) setIsLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;
      if (event === 'SIGNED_IN') {
        setAuthMessage(null);
      }
      setSession(nextSession);
      const shouldBlock = event !== 'TOKEN_REFRESHED';
      if (shouldBlock) {
        setIsLoading(true);
      }
      void loadProfileForSession(nextSession).finally(() => {
        if (isMounted && shouldBlock) setIsLoading(false);
      });
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForSession]);

  const refreshProfile = useCallback(async () => {
    await loadProfileForSession(session);
  }, [loadProfileForSession, session]);

  const clearAuthMessage = useCallback(() => setAuthMessage(null), []);

  const signOut = useCallback(async (): Promise<boolean> => {
    if (!supabase) {
      setSession(null);
      setRole(null);
      setFullName('');
      setPhone('');
      return true;
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(error.message);
        return false;
      }
      setSession(null);
      setRole(null);
      setFullName('');
      setPhone('');
      toast.success('You have been logged out successfully.');
      return true;
    } catch (signOutError) {
      toast.error(
        signOutError instanceof Error
          ? signOutError.message
          : 'Unable to log out right now. Please try again.',
      );
      return false;
    }
  }, [toast]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      role,
      fullName,
      phone,
      isAdmin: role === 'admin',
      isLoading,
      isConfigured: isSupabaseConfigured,
      authMessage,
      clearAuthMessage,
      setAuthMessage,
      signOut,
      refreshProfile,
    }),
    [
      session,
      role,
      fullName,
      phone,
      isLoading,
      authMessage,
      clearAuthMessage,
      signOut,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
