/**
 * The unsent interview answer, kept in this tab across reloads. It is stored
 * per account, so one person's draft never shows to the next.
 */
const STORAGE_KEY = 'career-interview-draft';

const getStorageKey = (userId: string) => `${STORAGE_KEY}:${userId}`;

export function getInterviewDraft(userId: string | undefined): string {
  if (!userId) return '';
  try {
    return window.sessionStorage.getItem(getStorageKey(userId)) ?? '';
  } catch {
    return '';
  }
}

/** Best effort: the composer still works when storage is unavailable. */
export function setInterviewDraft(userId: string | undefined, value: string): void {
  if (!userId) return;
  try {
    if (value) {
      window.sessionStorage.setItem(getStorageKey(userId), value);
    } else {
      window.sessionStorage.removeItem(getStorageKey(userId));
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
