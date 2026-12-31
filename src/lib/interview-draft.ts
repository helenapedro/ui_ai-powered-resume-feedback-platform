/**
 * The unsent interview answer, kept in this tab across reloads. It is stored
 * per account and interview, so one person's draft never shows to the next,
 * and an answer about one topic never lands in another.
 */
const STORAGE_KEY = 'career-interview-draft';

const getStorageKey = (userId: string, sessionId: string) =>
  `${STORAGE_KEY}:${userId}:${sessionId}`;

export function getInterviewDraft(userId: string | undefined, sessionId: string | null): string {
  if (!userId || !sessionId) return '';
  try {
    return window.sessionStorage.getItem(getStorageKey(userId, sessionId)) ?? '';
  } catch {
    return '';
  }
}

/** Best effort: the composer still works when storage is unavailable. */
export function setInterviewDraft(
  userId: string | undefined,
  sessionId: string | null,
  value: string,
): void {
  if (!userId || !sessionId) return;
  try {
    if (value) {
      window.sessionStorage.setItem(getStorageKey(userId, sessionId), value);
    } else {
      window.sessionStorage.removeItem(getStorageKey(userId, sessionId));
    }
  } catch {
    // Nothing to do.
  }
}

/**
 * Removes every account's draft, and the one without an owner that earlier
 * versions saved under the bare key.
 */
export function clearInterviewDrafts(): void {
  try {
    Object.keys(window.sessionStorage)
      .filter((key) => key.startsWith(STORAGE_KEY))
      .forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Nothing to do.
  }
}
