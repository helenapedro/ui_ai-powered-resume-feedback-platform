/** The last resume created here, so that leaving the page does not lose it. */
export interface StoredGeneration {
  jobId: string;
  /** Size of the profile at that time: a deleted item leaves no other trace. */
  itemCount: number;
}

/** Stored per account. The server refuses another person's job as well. */
const getStorageKey = (userId: string) => `career-resume-generation:${userId}`;

export function getStoredGeneration(userId: string | undefined): StoredGeneration | null {
  if (!userId) return null;
  try {
    const stored = JSON.parse(window.localStorage.getItem(getStorageKey(userId)) ?? 'null');
    return typeof stored?.jobId === 'string' ? (stored as StoredGeneration) : null;
  } catch {
    return null;
  }
}

/** Best effort: the page still works when storage is unavailable. */
export function setStoredGeneration(
  userId: string | undefined,
  generation: StoredGeneration | null,
): void {
  if (!userId) return;
  try {
    if (generation) {
      window.localStorage.setItem(getStorageKey(userId), JSON.stringify(generation));
    } else {
      window.localStorage.removeItem(getStorageKey(userId));
    }
  } catch {
    // Nothing to do.
  }
}
