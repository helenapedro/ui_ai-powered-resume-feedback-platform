import { createContext } from 'react';
import type { User } from '@/types';

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  /**
   * Changes when the app must forget everything it holds: on sign-out, and
   * when a different account signs in. An expired session keeps it, so the
   * same person gets their unfinished work back. Use it as the React key of
   * anything outside ProtectedRoute that holds account state.
   */
  accountEpoch: number;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  reactivate: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);
