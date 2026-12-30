import type { QueryKey } from '@tanstack/react-query';

export const queryKeys = {
  resumes: {
    all: ['resumes'] as const,
    detail: (resumeId: string) => ['resumes', resumeId] as const,
    comments: (resumeId: string, versionId: string) =>
      ['resumes', resumeId, 'versions', versionId, 'comments'] as const,
    shareLinks: (resumeId: string) => ['resumes', resumeId, 'share-links'] as const,
    targetOpportunities: (resumeId: string) => ['resumes', resumeId, 'target-opportunities'] as const,
    targetedVersionLinks: (resumeId: string) => ['resumes', resumeId, 'target-opportunities', 'links'] as const,
    targetedReviewJob: (resumeId: string, opportunityId: string) =>
      ['resumes', resumeId, 'target-opportunities', opportunityId, 'targeted-review-job'] as const,
    targetedReview: (resumeId: string, opportunityId: string) =>
      ['resumes', resumeId, 'target-opportunities', opportunityId, 'targeted-review'] as const,
    targetedComparisonJob: (resumeId: string, opportunityId: string, versionId: string) =>
      ['resumes', resumeId, 'target-opportunities', opportunityId, 'versions', versionId, 'targeted-comparison-job'] as const,
    targetedComparison: (resumeId: string, opportunityId: string, versionId: string) =>
      ['resumes', resumeId, 'target-opportunities', opportunityId, 'versions', versionId, 'targeted-comparison'] as const,
    aiJob: (resumeId: string, versionId: string) =>
      ['resumes', resumeId, 'versions', versionId, 'ai-job'] as const,
    aiFeedback: (resumeId: string, versionId: string) =>
      ['resumes', resumeId, 'versions', versionId, 'ai-feedback'] as const,
    aiProgress: (resumeId: string, versionId: string) =>
      ['resumes', resumeId, 'versions', versionId, 'ai-progress'] as const,
  },
  sharedResume: {
    detail: (token: string) => ['shared-resume', token] as const,
    comments: (token: string) => ['shared-resume', token, 'comments'] as const,
  },
  careerProfile: {
    profile: ['career-profile'] as const,
    session: (sessionId: string) => ['career-profile', 'sessions', sessionId] as const,
    resumeGeneration: (jobId: string) => ['career-profile', 'resume-generations', jobId] as const,
  },
  currentUser: ['current-user'] as const,
};

/**
 * True for data that belongs to the signed-in account. Only the public part
 * of a share link does not: it is the same for everyone, signed in or not.
 */
export function isAccountQuery(queryKey: QueryKey): boolean {
  return queryKey[0] !== 'shared-resume' || queryKey.length > 2;
}
