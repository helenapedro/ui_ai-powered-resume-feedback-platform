import type { CareerSectionKind, CareerTextImportExperience } from '@/types';

/** What was found in the pasted text, with the person's edits. */
export interface QuickBuildBatch {
  importId: string;
  language: 'en' | 'pt' | null;
  experiences: CareerTextImportExperience[];
  sections: Record<CareerSectionKind, string[]>;
}

export interface QuickBuildDraft {
  text: string;
  stage: 'paste' | 'review' | 'empty';
  /** The last request, so that repeating it does not import a second time. */
  attempt: { text: string; key: string } | null;
  batch: QuickBuildBatch | null;
}

export const EMPTY_QUICK_BUILD_DRAFT: QuickBuildDraft = {
  text: '',
  stage: 'paste',
  attempt: null,
  batch: null,
};

/**
 * Unfinished Quick Build work, kept in this tab across reloads. It is stored
 * per account, so one person's resume text never shows to the next.
 */
const STORAGE_KEY = 'career-quick-build';

const getStorageKey = (userId: string) => `${STORAGE_KEY}:${userId}`;

export function getQuickBuildDraft(userId: string | undefined): QuickBuildDraft {
  if (!userId) return EMPTY_QUICK_BUILD_DRAFT;
  try {
    const stored = window.sessionStorage.getItem(getStorageKey(userId));
    return stored ? (JSON.parse(stored) as QuickBuildDraft) : EMPTY_QUICK_BUILD_DRAFT;
  } catch {
    return EMPTY_QUICK_BUILD_DRAFT;
  }
}

/** Best effort: Quick Build still works when storage is unavailable. */
export function setQuickBuildDraft(userId: string | undefined, draft: QuickBuildDraft): void {
  if (!userId) return;
  try {
    if (draft.text || draft.batch) {
      window.sessionStorage.setItem(getStorageKey(userId), JSON.stringify(draft));
    } else {
      window.sessionStorage.removeItem(getStorageKey(userId));
    }
  } catch {
    // Nothing to do.
  }
}

/** Removes every account's unfinished work. */
export function clearQuickBuildDrafts(): void {
  try {
    Object.keys(window.sessionStorage)
      .filter((key) => key.startsWith(STORAGE_KEY))
      .forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Nothing to do.
  }
}
