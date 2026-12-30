import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { issueToken } from './fakeApi';

/** Inside another site's iframe, storage can throw instead of answering. */

const loadSession = async () => {
  vi.resetModules();
  return (await import('@/services/session')).sessionService;
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

it('signs in and out in memory when storage throws on every use', async () => {
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError');
  };
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });
  const session = await loadSession();
  expect(session.getToken()).toBeNull();
  session.setToken(issueToken('alpha'));
  expect(session.sync()).toEqual({ changed: false, signedOut: false });
  expect(session.getCurrentUser()?.id).toBe('alpha-id');
  session.signOut();
  expect(session.getCurrentUser()).toBeNull();
});

it('keeps a sign-in that could only be read, not stored', async () => {
  localStorage.setItem('token', issueToken('alpha'));
  const real = localStorage;
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => real.getItem(key),
    removeItem: (key: string) => real.removeItem(key),
    setItem: () => {
      throw new DOMException('full', 'QuotaExceededError');
    },
  });
  const session = await loadSession();
  session.setToken(issueToken('beta'));
  session.sync();
  expect(session.getCurrentUser()?.id).toBe('beta-id');
  session.signOut();
  session.sync();
  expect(session.getCurrentUser()).toBeNull();
});
