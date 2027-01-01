import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { careerProfileService } from '@/services/career-profile';
import { userService } from '@/services/users';
import { ApiError } from '@/services/api-errors';
import { queryKeys } from '@/features/queries/keys';
import { useInvalidatingMutation } from '@/features/queries/useInvalidatingMutation';
import type {
  CareerCancelSessionRequest,
  CareerConfirmProposalRequest,
  CareerConfirmTextImportRequest,
  CareerCreateSectionEntryRequest,
  CareerInterviewTopic,
  CareerResumeImportRequest,
  CareerSubmitTurnRequest,
  CareerTextImportRequest,
  CareerUpdateExperienceRequest,
} from '@/types';

export function useCareerProfileQuery() {
  return useQuery({
    queryKey: queryKeys.careerProfile.profile,
    queryFn: () => careerProfileService.getProfile(),
  });
}

export function useCurrentUserQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: () => userService.getMe(),
    enabled,
  });
}

export function useCareerSessionQuery(sessionId: string | null) {
  return useQuery({
    queryKey: queryKeys.careerProfile.session(sessionId ?? ''),
    queryFn: () => careerProfileService.getSession(sessionId ?? ''),
    enabled: sessionId !== null,
  });
}

/** Reads the session now and once: a caller waiting for it needs an answer. */
export function useRefreshCareerSession(sessionId: string) {
  const queryClient = useQueryClient();
  return useCallback(
    () =>
      queryClient.fetchQuery({
        queryKey: queryKeys.careerProfile.session(sessionId),
        queryFn: () => careerProfileService.getSession(sessionId),
        staleTime: 0,
      }),
    [queryClient, sessionId],
  );
}

export function useCreateCareerSessionMutation() {
  return useMutation({
    mutationFn: (topic: CareerInterviewTopic) => careerProfileService.createSession(topic),
  });
}

const GENERATION_CHECK_MS = 3000;

/** Follows a resume being created until it is done or has failed. */
export function useResumeGenerationQuery(jobId: string | null) {
  return useQuery({
    queryKey: queryKeys.careerProfile.resumeGeneration(jobId ?? ''),
    queryFn: () => careerProfileService.getResumeGeneration(jobId ?? ''),
    enabled: jobId !== null,
    // A 404 is an answer: that resume was deleted.
    retry: (failures, error) =>
      failures < 3 && !(error instanceof ApiError && [403, 404].includes(error.status)),
    refetchInterval: ({ state }) =>
      state.data && ['PENDING', 'PROCESSING'].includes(state.data.status)
        ? GENERATION_CHECK_MS
        : false,
  });
}

export function useGenerateCareerResumeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (language: 'en' | 'pt') => careerProfileService.generateResume(language),
    onSuccess: (job) =>
      queryClient.setQueryData(queryKeys.careerProfile.resumeGeneration(job.jobId), job),
  });
}

export function useImportResumeToCareerProfileMutation() {
  return useMutation({
    mutationFn: (request: CareerResumeImportRequest) =>
      careerProfileService.importFromResume(request),
  });
}

export function useImportCareerTextMutation() {
  return useMutation({
    mutationFn: (request: CareerTextImportRequest) => careerProfileService.importText(request),
  });
}

export function useConfirmCareerTextImportMutation() {
  return useInvalidatingMutation({
    mutationFn: ({
      importId,
      request,
    }: {
      importId: string;
      request: CareerConfirmTextImportRequest;
    }) => careerProfileService.confirmTextImport(importId, request),
    getQueryKeys: () => [queryKeys.careerProfile.profile],
  });
}

export function useUpdateCareerExperienceMutation(originProposalId: string) {
  return useInvalidatingMutation({
    mutationFn: (request: CareerUpdateExperienceRequest) =>
      careerProfileService.updateExperience(originProposalId, request),
    getQueryKeys: () => [queryKeys.careerProfile.profile],
  });
}

export function useDeleteCareerExperienceMutation(originProposalId: string) {
  return useInvalidatingMutation({
    mutationFn: () => careerProfileService.deleteExperience(originProposalId),
    getQueryKeys: () => [queryKeys.careerProfile.profile],
  });
}

/**
 * Stays pending until the profile is read again, so the page never shows
 * the old text after a save. After a failure it is read again too: the
 * entry may be gone, deleted in another tab.
 */
function useCareerEditMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.careerProfile.profile, exact: true });
  return useMutation({
    mutationFn,
    onSuccess: refresh,
    onError: () => void refresh(),
  });
}

export function useUpdateCareerSummaryMutation() {
  return useCareerEditMutation((summary: string | null) =>
    careerProfileService.updateSummary(summary),
  );
}

export function useCreateCareerSectionEntryMutation() {
  return useCareerEditMutation((request: CareerCreateSectionEntryRequest) =>
    careerProfileService.createSectionEntry(request),
  );
}

export function useUpdateCareerSectionEntryMutation(originProposalId: string) {
  return useCareerEditMutation((entry: string) =>
    careerProfileService.updateSectionEntry(originProposalId, entry),
  );
}

export function useDeleteCareerSectionEntryMutation(originProposalId: string) {
  return useCareerEditMutation((_: void) =>
    careerProfileService.deleteSectionEntry(originProposalId),
  );
}

export function useTranscribeCareerAudioMutation(sessionId: string) {
  return useMutation({
    mutationFn: ({ audio, filename }: { audio: Blob; filename: string }) =>
      careerProfileService.transcribeAudio(sessionId, audio, filename),
  });
}

/** The caller reads the session again, also after a failure. */
export function useSubmitCareerTurnMutation(sessionId: string) {
  return useMutation({
    mutationFn: (request: CareerSubmitTurnRequest) =>
      careerProfileService.submitTurn(sessionId, request),
  });
}

export function useConfirmCareerProposalMutation(sessionId: string) {
  return useInvalidatingMutation({
    mutationFn: (request: CareerConfirmProposalRequest) =>
      careerProfileService.confirmProposal(sessionId, request),
    getQueryKeys: () => [
      queryKeys.careerProfile.session(sessionId),
      queryKeys.careerProfile.profile,
    ],
  });
}

export function useCancelCareerSessionMutation(sessionId: string) {
  return useInvalidatingMutation({
    mutationFn: (request: CareerCancelSessionRequest) =>
      careerProfileService.cancelSession(sessionId, request),
    getQueryKeys: () => [queryKeys.careerProfile.session(sessionId)],
  });
}
