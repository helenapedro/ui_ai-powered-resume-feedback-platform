import type { User } from '@/types';

const TOKEN_KEY = 'token';
const USER_KEY = 'session-user';
/** Changes on each deliberate sign-out, so other tabs forget too. */
const SIGN_OUT_KEY = 'session-sign-out';
const SESSION_EXPIRED_EVENT = 'session:expired';

type JwtPayload = {
  sub?: string;
  email?: string;
  role?: string;
};

function decodeJwtPayload(token: string): JwtPayload | null {
  const payloadPart = token.split('.')[1];
  if (!payloadPart) {
    return null;
  }

  try {
    const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    return JSON.parse(atob(padded)) as JwtPayload;
  } catch {
    return null;
  }
}

function userFromToken(token: string | null): User | null {
  const payload = token ? decodeJwtPayload(token) : null;
  if (!payload?.sub || !payload.email) {
    return null;
  }

  return {
    id: payload.sub,
    email: payload.email,
    isAdmin: payload.role === 'ADMIN',
  };
}

type StoredSession = { token: string | null; signOut: string | null };

/** Null when storage is blocked, as it can be inside another site's iframe. */
function readStorage(): StoredSession | null {
  try {
    return {
      token: localStorage.getItem(TOKEN_KEY),
      signOut: localStorage.getItem(SIGN_OUT_KEY),
    };
  } catch {
    return null;
  }
}

/** False when storage refused the change. */
function changeStorage(change: () => void): boolean {
  try {
    change();
    return true;
  } catch {
    return false;
  }
}

/**
 * The sign-in token. localStorage carries it across reloads and tabs, but
 * calls use the copy in this tab's memory. Otherwise a sign-in in another tab
 * would make this one act for an account it is not showing. This tab changes
 * account only through sync, together with the screen (see AuthContext).
 */
const initial = readStorage();
let token = initial?.token ?? null;
let seenSignOut = initial?.signOut ?? null;
/** True while this tab's token could not be stored; storage is then no guide. */
let memoryOnly = false;

const ownsStoredToken = () => token !== null && readStorage()?.token === token;

export const sessionService = {
  getToken(): string | null {
    return token;
  },

  setToken(nextToken: string): void {
    token = nextToken;
    const user = userFromToken(nextToken);
    memoryOnly = !changeStorage(() => {
      localStorage.setItem(TOKEN_KEY, nextToken);
      if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_KEY);
      }
    });
    if (memoryOnly) {
      // Do not leave an older account behind for the next reload.
      changeStorage(() => localStorage.removeItem(TOKEN_KEY));
    }
  },

  /** Drops this tab's token. A newer one stored by another tab stays. */
  clearToken(options: { notify?: boolean } = {}): void {
    if (ownsStoredToken()) {
      changeStorage(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      });
    }
    token = null;
    memoryOnly = false;

    if (options.notify) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
  },

  /** A deliberate sign-out, which the other tabs follow. */
  signOut(): void {
    if (ownsStoredToken()) {
      seenSignOut = `${Date.now()}-${Math.random()}`;
      changeStorage(() => localStorage.setItem(SIGN_OUT_KEY, seenSignOut!));
    }
    this.clearToken();
  },

  /**
   * Catches up with the other tabs. It compares state instead of reading
   * events, so late, merged, or missed events are all fine.
   */
  sync(): { changed: boolean; signedOut: boolean } {
    const stored = readStorage();
    if (!stored || memoryOnly) {
      return { changed: false, signedOut: false };
    }

    const changed = stored.token !== token;
    const signedOut = stored.signOut !== null && stored.signOut !== seenSignOut;
    token = stored.token;
    seenSignOut = stored.signOut;
    return { changed, signedOut };
  },

  getCurrentUser(): User | null {
    return userFromToken(token);
  },

  /**
   * For work with several steps: call it at the start, and the returned
   * function tells whether another account has taken over since. The next
   * step would then run as that account.
   */
  watchAccount(): () => boolean {
    const startedAs = userFromToken(token)?.id;
    return () => {
      const current = userFromToken(token)?.id;
      return current !== undefined && current !== startedAs;
    };
  },

  isAuthenticated(): boolean {
    return Boolean(token);
  },

  expiredEventName: SESSION_EXPIRED_EVENT,
};
