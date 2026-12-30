import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AuthContext, type AuthContextType } from '@/contexts/auth-context';
import { isAccountQuery } from '@/features/queries/keys';
import { clearInterviewDrafts } from '@/lib/interview-draft';
import { clearQuickBuildDrafts } from '@/lib/quick-build-draft';
import { authService } from '@/services/auth';
import { sessionService } from '@/services/session';
import type { User } from '@/types';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() => {
    sessionService.sync();
    return authService.getUser();
  });
  const [isLoading, setIsLoading] = useState(false);
  const [accountEpoch, setAccountEpoch] = useState(0);
  // The last account whose data this tab still holds. It outlives an expired
  // session, but not a sign-out.
  const heldAccountRef = useRef(user?.id ?? null);

  /** Drops everything held for the previous account. */
  const forget = useCallback(() => {
    heldAccountRef.current = null;
    queryClient.removeQueries({ predicate: (query) => isAccountQuery(query.queryKey) });
    queryClient.getMutationCache().clear();
    clearInterviewDrafts();
    clearQuickBuildDrafts();
    setAccountEpoch((epoch) => epoch + 1);
  }, [queryClient]);

  /** Shows the account whose token this tab now uses, if any. */
  const showCurrentAccount = useCallback(() => {
    const nextUser = authService.getUser();
    if (nextUser) {
      if (heldAccountRef.current !== null && heldAccountRef.current !== nextUser.id) {
        forget();
      }
      heldAccountRef.current = nextUser.id;
    }
    setUser(nextUser);
  }, [forget]);

  useEffect(() => {
    window.addEventListener(sessionService.expiredEventName, showCurrentAccount);
    return () => window.removeEventListener(sessionService.expiredEventName, showCurrentAccount);
  }, [showCurrentAccount]);

  // Follow sign-ins and sign-outs made in other tabs. Focus covers a storage
  // event missed while this tab was frozen.
  useEffect(() => {
    const follow = () => {
      const { changed, signedOut } = sessionService.sync();
      if (signedOut) {
        forget();
      }
      if (changed || signedOut) {
        showCurrentAccount();
      }
    };

    window.addEventListener('storage', follow);
    window.addEventListener('focus', follow);
    return () => {
      window.removeEventListener('storage', follow);
      window.removeEventListener('focus', follow);
    };
  }, [forget, showCurrentAccount]);

  const runAuthTask = useCallback(
    async (task: () => Promise<unknown>) => {
      setIsLoading(true);
      try {
        await task();
        showCurrentAccount();
      } finally {
        setIsLoading(false);
      }
    },
    [showCurrentAccount]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      await runAuthTask(() => authService.login({ email, password }));
    },
    [runAuthTask]
  );

  const register = useCallback(
    async (email: string, password: string) => {
      await runAuthTask(() => authService.register({ email, password }));
    },
    [runAuthTask]
  );

  const loginWithGoogle = useCallback(
    async (idToken: string) => {
      await runAuthTask(() => authService.loginWithGoogle(idToken));
    },
    [runAuthTask]
  );

  const reactivate = useCallback(
    async (email: string, password: string) => {
      await runAuthTask(() => authService.reactivate({ email, password }));
    },
    [runAuthTask]
  );

  const logout = useCallback(() => {
    authService.logout();
    forget();
    setUser(null);
    setIsLoading(false);
  }, [forget]);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      accountEpoch,
      login,
      register,
      loginWithGoogle,
      reactivate,
      logout,
    }),
    [accountEpoch, isLoading, login, loginWithGoogle, logout, reactivate, register, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
