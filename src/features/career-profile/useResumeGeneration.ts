import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/useAuth';
import { useLanguage, type TranslationKey } from '@/contexts/LanguageContext';
import {
  useGenerateCareerResumeMutation,
  useResumeGenerationQuery,
} from '@/features/career-profile/queries';
import {
  getStoredGeneration,
  setStoredGeneration,
  type StoredGeneration,
} from '@/lib/resume-generation';
import { ApiError } from '@/services/api-errors';
import type { CareerProfileResponse } from '@/types';

function describe(failure: unknown): TranslationKey {
  if (failure instanceof ApiError && failure.status === 403) return 'careerResumes.errorReadOnly';
  if (failure instanceof ApiError && failure.status === 400) return 'careerResumes.errorEmpty';
  return 'careerResumes.errorUnavailable';
}

/**
 * Creates the PDF of the confirmed profile. The server does it in the
 * background, one at a time per account, and saves it as a normal resume.
 */
export function useResumeGeneration({ items, updatedAt }: CareerProfileResponse) {
  const userId = useAuth().user?.id;
  const { language } = useLanguage();
  const [stored, setStored] = useState(() => getStoredGeneration(userId));
  const createMutation = useGenerateCareerResumeMutation();
  const jobQuery = useResumeGenerationQuery(stored?.jobId ?? null);

  const remember = (next: StoredGeneration | null) => {
    setStored(next);
    setStoredGeneration(userId, next);
  };

  // The job is deleted together with the resume it created.
  const isGone = jobQuery.error instanceof ApiError && jobQuery.error.status === 404;
  useEffect(() => {
    if (!isGone) return;
    setStored(null);
    setStoredGeneration(userId, null);
  }, [isGone, userId]);

  const job = stored && !isGone ? jobQuery.data ?? null : null;
  const isRunning = job?.status === 'PENDING' || job?.status === 'PROCESSING';
  const done =
    job?.status === 'DONE' && job.resumeId && job.resumeVersionId
      ? { resumeId: job.resumeId, versionId: job.resumeVersionId, finishedAt: job.finishedAt }
      : null;
  const createdAt = job ? Date.parse(job.createdAt) : 0;
  const isOutdated =
    done !== null &&
    stored !== null &&
    (items.length !== stored.itemCount ||
      (updatedAt ? Date.parse(updatedAt) > createdAt : false) ||
      items.some((item) => Date.parse(item.updatedAt ?? item.createdAt) > createdAt));

  const create = () => {
    if (createMutation.isPending || isRunning) return;
    createMutation.mutate(language, {
      onSuccess: (created) => remember({ jobId: created.jobId, itemCount: items.length }),
    });
  };

  return {
    create,
    isBusy: createMutation.isPending || isRunning,
    /** Not known yet whether an earlier PDF is still being made. */
    isChecking: stored !== null && jobQuery.isPending,
    /** Asking for progress fails, though the PDF may well be on its way. */
    isUnreachable: stored !== null && jobQuery.isError && !isGone && done === null,
    checkAgain: () => void jobQuery.refetch(),
    hasFailed: job?.status === 'FAILED' && !createMutation.isPending,
    error: createMutation.error ? describe(createMutation.error) : null,
    done,
    isOutdated,
  };
}
