import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/useAuth';
import { useLanguage, type TranslationKey } from '@/contexts/LanguageContext';
import {
  useConfirmCareerTextImportMutation,
  useImportCareerTextMutation,
} from '@/features/career-profile/queries';
import { CAREER_FACT_FIELDS } from '@/features/career-profile/useCareerInterview';
import { CAREER_SECTION_KINDS } from '@/lib/career-profile';
import {
  EMPTY_QUICK_BUILD_DRAFT,
  getQuickBuildDraft,
  setQuickBuildDraft,
  type QuickBuildBatch,
  type QuickBuildDraft,
} from '@/lib/quick-build-draft';
import { ApiError } from '@/services/api-errors';
import type { CareerFactField, CareerSectionKind } from '@/types';

export const MAX_QUICK_BUILD_TEXT = 30000;

/**
 * A long text can take longer than the connection allows. The server goes on
 * reading it, and answers "in progress" to the same key until it is done.
 */
const PROGRESS_CHECKS = 15;
const PROGRESS_INTERVAL_MS = 2000;

export interface QuickBuildResult {
  saved: number;
  skipped: number;
  /** Confirmed earlier: nothing was saved this time. */
  already: boolean;
}

const isCode = (error: unknown, code: string) => error instanceof ApiError && error.code === code;

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const cleanSections = (sections: QuickBuildBatch['sections']) =>
  Object.fromEntries(
    CAREER_SECTION_KINDS.map((kind) => [
      kind,
      sections[kind].map((entry) => entry.trim()).filter(Boolean),
    ]),
  ) as QuickBuildBatch['sections'];

const hasContent = (batch: QuickBuildBatch) =>
  batch.experiences.length > 0 ||
  Object.values(cleanSections(batch.sections)).some((entries) => entries.length > 0);

/** The server explains itself in English, so known reasons are translated. */
function reasonKey(field: string, message: string): TranslationKey | null {
  if (message === 'is required') return 'quickBuild.fieldRequired';
  if (message.startsWith('must be at most')) return 'quickBuild.fieldTooLong';
  if (message.includes('before start_date')) return 'quickBuild.fieldDateOrder';
  if (message.includes('outside the supported range')) return 'quickBuild.fieldDateRange';
  if (field === 'start_date') return 'quickBuild.fieldStartDate';
  if (field === 'end_date') return 'quickBuild.fieldEndDate';
  return null;
}

/**
 * Quick Build: paste text, review what was found, confirm once. Nothing is on
 * the profile before that confirmation.
 */
export function useQuickBuild() {
  const userId = useAuth().user?.id;
  const { language, t } = useLanguage();
  const [draft, setDraft] = useState<QuickBuildDraft>(() => getQuickBuildDraft(userId));
  const [result, setResult] = useState<QuickBuildResult | null>(null);
  const [busy, setBusy] = useState<'importing' | 'confirming' | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);
  /** By server path, such as experiences[0].start_date or sections.skills. */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const importMutation = useImportCareerTextMutation();
  const confirmMutation = useConfirmCareerTextImportMutation();

  // False once the page is gone, for example because another account took
  // over. Asking again then would send this text to that account.
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const update = useCallback(
    (next: QuickBuildDraft) => {
      setDraft(next);
      setQuickBuildDraft(userId, next);
    },
    [userId],
  );

  const setText = (text: string) => update({ ...draft, text });

  const setBatch = (batch: QuickBuildBatch) => {
    update({ ...draft, batch });
    setFieldErrors({});
    setError(null);
  };

  const editText = () => {
    setError(null);
    setFieldErrors({});
    update({ ...draft, stage: 'paste' });
  };

  const describe = (failure: unknown): TranslationKey => {
    if (isCode(failure, 'TEXT_IMPORT_IN_PROGRESS')) return 'quickBuild.errorInProgress';
    if (isCode(failure, 'CAREER_TEXT_IMPORT_NOT_FOUND')) return 'quickBuild.errorNotFound';
    if (failure instanceof ApiError && failure.status === 400) return 'quickBuild.errorInvalid';
    return 'quickBuild.errorUnavailable';
  };

  const build = async () => {
    const { text, attempt, batch } = draft;
    if (busy || !text.trim() || text.length > MAX_QUICK_BUILD_TEXT) return;
    setError(null);
    // Going back without changing the text must not undo the review.
    if (batch && attempt?.text === text) {
      update({ ...draft, stage: hasContent(batch) ? 'review' : 'empty' });
      return;
    }
    const key = attempt?.text === text ? attempt.key : crypto.randomUUID();
    const started: QuickBuildDraft = { text, stage: 'paste', attempt: { text, key }, batch: null };
    update(started);
    setBusy('importing');
    try {
      for (let check = 0; ; check += 1) {
        try {
          const found = await importMutation.mutateAsync({ text, language, idempotencyKey: key });
          if (!isMountedRef.current) return;
          if (found.status === 'CONFIRMED') {
            update(EMPTY_QUICK_BUILD_DRAFT);
            setResult({ saved: 0, skipped: 0, already: true });
            return;
          }
          const next: QuickBuildBatch = {
            importId: found.importId,
            language: found.language,
            experiences: found.experiences,
            sections: Object.fromEntries(
              CAREER_SECTION_KINDS.map((kind) => [kind, found.sections?.[kind] ?? []]),
            ) as QuickBuildBatch['sections'],
          };
          update({ ...started, batch: next, stage: hasContent(next) ? 'review' : 'empty' });
          return;
        } catch (failure) {
          if (!isMountedRef.current) return;
          if (!isCode(failure, 'TEXT_IMPORT_IN_PROGRESS') || check >= PROGRESS_CHECKS) {
            throw failure;
          }
          setIsWaiting(true);
          await wait(PROGRESS_INTERVAL_MS);
          if (!isMountedRef.current) return;
        }
      }
    } catch (failure) {
      setError(describe(failure));
    } finally {
      if (isMountedRef.current) {
        setIsWaiting(false);
        setBusy(null);
      }
    }
  };

  const showFieldErrors = (errors: Record<string, string>) => {
    setFieldErrors(errors);
    setError('quickBuild.errorFields');
  };

  const confirm = async () => {
    const { batch } = draft;
    if (busy || !batch || !hasContent(batch)) return;
    const missing: Record<string, string> = {};
    batch.experiences.forEach((experience, index) =>
      CAREER_FACT_FIELDS.forEach((field) => {
        if (!experience[field]?.trim()) {
          missing[`experiences[${index}].${field}`] = t('quickBuild.fieldRequired');
        }
      }),
    );
    if (Object.keys(missing).length > 0) {
      showFieldErrors(missing);
      return;
    }
    setBusy('confirming');
    setError(null);
    setFieldErrors({});
    const finish = (next: QuickBuildResult) => {
      // Also when the page is gone, so that it is not offered again.
      if (getQuickBuildDraft(userId).batch?.importId === batch.importId) {
        setQuickBuildDraft(userId, EMPTY_QUICK_BUILD_DRAFT);
      }
      setDraft(EMPTY_QUICK_BUILD_DRAFT);
      setResult(next);
    };
    try {
      const saved = await confirmMutation.mutateAsync({
        importId: batch.importId,
        request: { experiences: batch.experiences, sections: cleanSections(batch.sections) },
      });
      finish({
        saved: saved.confirmedExperiences + saved.confirmedSections,
        skipped: saved.skippedDuplicates + saved.skippedSectionDuplicates,
        already: false,
      });
    } catch (failure) {
      if (isCode(failure, 'TEXT_IMPORT_ALREADY_CONFIRMED')) {
        finish({ saved: 0, skipped: 0, already: true });
        return;
      }
      if (!isMountedRef.current) return;
      const details = failure instanceof ApiError ? failure.details?.fieldErrors : undefined;
      if (details) {
        showFieldErrors(
          Object.fromEntries(
            Object.entries(details).map(([path, message]) => {
              const key = reasonKey(path.split('.').pop() ?? '', message);
              return [path, key ? t(key) : message];
            }),
          ),
        );
      } else {
        // The server no longer has this import: reading the text starts over.
        if (isCode(failure, 'CAREER_TEXT_IMPORT_NOT_FOUND')) update({ ...draft, attempt: null });
        setError(describe(failure));
      }
    } finally {
      if (isMountedRef.current) setBusy(null);
    }
  };

  return {
    stage: result ? ('done' as const) : draft.stage,
    text: draft.text,
    setText,
    batch: draft.batch,
    setBatch,
    canConfirm: draft.batch !== null && hasContent(draft.batch),
    busy,
    isWaiting,
    error,
    experienceError: (index: number, field: CareerFactField): string | undefined =>
      fieldErrors[`experiences[${index}].${field}`],
    sectionError: (kind: CareerSectionKind): string | undefined =>
      Object.entries(fieldErrors).find(([path]) => path.startsWith(`sections.${kind}`))?.[1],
    result,
    build,
    confirm,
    editText,
    startAgain: () => {
      setResult(null);
      setError(null);
      setFieldErrors({});
      update(EMPTY_QUICK_BUILD_DRAFT);
    },
  };
}
