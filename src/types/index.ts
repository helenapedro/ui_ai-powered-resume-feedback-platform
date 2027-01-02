export interface User {
  id: string;
  username?: string;
  email: string;
  isAdmin?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ResumeSummary {
  id: string;
  title: string;
  currentVersionId: string | null;
  createdAt: string;
}

export interface ResumeVersion {
  id: string;
  versionNumber: number;
  originalFilename: string;
  contentType: string;
  fileSizeBytes?: number;
  createdById?: string;
  createdAt: string;
}

export interface ResumeWithVersions {
  resume: ResumeSummary;
  versions: ResumeVersion[];
}

export interface Resume {
  _id?: string;
  id: string;
  title: string;
  currentVersionId: string | null;
  posterId?: User;
  format?: 'pdf' | 'image';
  url?: string;
  description?: string;
  aiFeedback?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Comment {
  id: string;
  _id?: string;
  resumeVersionId: string;
  authorUserId: string | null;
  authorLabel: string;
  /** Whether the author's account owns the resume, as the server says. Never taken from the name. */
  authorIsOwner: boolean;
  body: string;
  anchorRef?: string | null;
  parentCommentId?: string | null;
  createdAt: string;
  updatedAt?: string | null;
  resumeId?: string;
  commenterId?: User;
  content?: string;
}

export interface PaginatedResponse<T> {
  resumes: T[];
  totalResumes: number;
  currentPage: number;
  totalPages: number;
}

export interface ApiError {
  message: string;
  error?: string;
}

export type SharePermission = 'VIEW' | 'COMMENT';

export interface SharedLink {
  id: string;
  token?: string;
  permission: SharePermission;
  allowDownload: boolean;
  expiresAt: string | null;
  revokedAt?: string | null;
  maxUses: number | null;
  useCount?: number;
  createdAt?: string;
  createdBy?: string;
}

export interface SharedResumeData {
  resumeId: string;
  currentVersionId: string;
  permission: SharePermission;
  allowDownload: boolean;
  expiresAt: string | null;
}

export type AiJobStatus = 'PENDING' | 'PROCESSING' | 'DONE' | 'FAILED';

export interface AiJobDTO {
  id: string;
  resumeVersionId: string;
  status: AiJobStatus;
  attemptCount: number;
  createdAt: string;
  updatedAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  errorCode: string | null;
  errorDetail: string | null;
  nextRetryAt: string | null;
}

export interface AiFeedbackDTO {
  resumeId: string;
  resumeVersionId: string;
  jobId: string;
  feedbackVersion: number;
  mongoDocId: string;
  model: string;
  promptVersion: string | null;
  createdAt: string;
  summary: string;
  strengths: string[];
  improvements: string[];
}

export type AiProgressStatus = string;

export interface AiProgressDTO {
  resumeId: string;
  resumeVersionId: string;
  baselineResumeVersionId: string;
  jobId: string;
  progressVersion: number;
  mongoDocId: string;
  model: string;
  promptVersion: string | null;
  createdAt: string;
  summary: string;
  progressStatus: AiProgressStatus;
  progressScore: number | null;
  score?: number | null;
  improvedAreas: string[];
  unchangedIssues: string[];
  newIssues: string[];
}

export type TargetOpportunityType =
  | 'JOB'
  | 'PUBLIC_EXAM'
  | 'SCHOLARSHIP'
  | 'INTERNSHIP'
  | 'PROMOTION'
  | 'CAREER_CHANGE'
  | 'OTHER';

export interface TargetOpportunity {
  id: string;
  resumeId: string;
  sourceResumeVersionId: string | null;
  opportunityType: TargetOpportunityType;
  organization: string | null;
  roleTitle: string | null;
  description: string;
  requirements: string[];
  notes: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface TargetedVersionLink {
  id: string;
  resumeId: string;
  targetOpportunityId: string;
  sourceResumeVersionId: string | null;
  targetedResumeVersionId: string;
  createdBy: string;
  createdAt: string;
}

export interface CreateTargetOpportunityRequest {
  sourceResumeVersionId?: string | null;
  opportunityType?: TargetOpportunityType;
  organization?: string | null;
  roleTitle?: string | null;
  description: string;
  requirements?: string[];
  notes?: string | null;
}

export type UpdateTargetOpportunityRequest = Partial<CreateTargetOpportunityRequest>;

export type TargetedReviewJobStatus = 'PENDING' | 'PROCESSING' | 'DONE' | 'FAILED';

export interface TargetedReviewJobDTO {
  id: string;
  targetOpportunityId: string;
  sourceResumeVersionId: string;
  status: TargetedReviewJobStatus;
  attemptCount: number;
  createdAt: string;
  updatedAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  errorCode: string | null;
  errorDetail: string | null;
  nextRetryAt: string | null;
  language: string | null;
}

export interface TargetedRequirementMatch {
  requirement: string;
  evidence: string[];
  confidence: string;
}

export interface TargetedWeakRequirement {
  requirement: string;
  currentEvidence: string;
  recommendedFix: string;
}

export interface TargetedMissingRequirement {
  requirement: string;
  candidateAction: string;
}

export interface TargetedRecommendedChange {
  section: string;
  change: string;
  rationale: string;
}

export interface TargetedReviewDTO {
  resumeId: string;
  sourceResumeVersionId: string;
  targetOpportunityId: string;
  jobId: string;
  reviewVersion: number;
  mongoDocId: string;
  model: string | null;
  promptVersion: string | null;
  createdAt: string;
  summary: string;
  fitScore: number | null;
  matchedRequirements: TargetedRequirementMatch[];
  weakRequirements: TargetedWeakRequirement[];
  missingRequirements: TargetedMissingRequirement[];
  recommendedChanges: TargetedRecommendedChange[];
  positioningAdvice: string[];
  integrityWarnings: string[];
}

export interface TargetedComparisonJobDTO {
  id: string;
  targetOpportunityId: string;
  targetedVersionLinkId: string;
  sourceResumeVersionId: string;
  targetedResumeVersionId: string;
  status: TargetedReviewJobStatus;
  attemptCount: number;
  createdAt: string;
  updatedAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  errorCode: string | null;
  errorDetail: string | null;
  nextRetryAt: string | null;
  language: string | null;
}

export interface TargetedComparisonDTO {
  resumeId: string;
  targetOpportunityId: string;
  targetedVersionLinkId: string;
  sourceResumeVersionId: string;
  targetedResumeVersionId: string;
  jobId: string;
  comparisonVersion: number;
  mongoDocId: string;
  model: string | null;
  promptVersion: string | null;
  createdAt: string;
  summary: string;
  alignmentScore: number | null;
  addressedRequirements: TargetedRequirementMatch[];
  stillWeakRequirements: TargetedWeakRequirement[];
  stillMissingRequirements: TargetedMissingRequirement[];
  remainingChanges: TargetedRecommendedChange[];
  evidenceGains: string[];
  integrityWarnings: string[];
}

export type CareerSessionStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'AWAITING_CONFIRMATION'
  | 'COMPLETED'
  | 'CANCELLED';

export type CareerMessageRole = 'USER' | 'AGENT';

export type CareerMessageResponseType = 'MESSAGE' | 'FOLLOW_UP' | 'PROPOSAL';

export type CareerProposalStatus = 'PENDING' | 'ACCEPTED' | 'EDITED' | 'REJECTED';

export type CareerConfirmationDecision = 'ACCEPT' | 'EDIT' | 'REJECT';

export type CareerProfileStatus = 'ACTIVE';

export type CareerItemConfirmationStatus = 'CONFIRMED';

/** What one guided interview is about. */
export type CareerInterviewTopic =
  | 'WORK_EXPERIENCE'
  | 'EDUCATION'
  | 'TRAINING'
  | 'LANGUAGE'
  | 'SKILL';

export type CareerFactField = 'employer' | 'job_title' | 'start_date' | 'end_date' | 'responsibilities';

export interface CareerSessionResponse {
  sessionId: string;
  profileId: string;
  status: CareerSessionStatus;
  sessionVersion: number;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  /** Missing from a server that predates topics: a job. */
  topic?: CareerInterviewTopic;
}

export interface CareerMessageResponse {
  messageId: string;
  sequence: number;
  role: CareerMessageRole;
  responseType: CareerMessageResponseType;
  content: string;
  correlationId: string | null;
  createdAt: string;
}

export interface CareerProposalResponse {
  proposalId: string;
  category: string;
  facts: Record<string, string>;
  confirmationStatus: CareerProposalStatus;
}

export interface CareerSessionDetailResponse {
  sessionId: string;
  profileId: string;
  status: CareerSessionStatus;
  sessionVersion: number;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  messages: CareerMessageResponse[];
  pendingProposal: CareerProposalResponse | null;
  facts: Record<string, string>;
  language: string | null;
  /** Missing from a server that predates topics: a job. */
  topic?: CareerInterviewTopic;
}

export interface CareerTurnResponse {
  sessionId: string;
  sessionVersion: number;
  status: CareerSessionStatus;
  type: CareerMessageResponseType;
  assistantMessage: string;
  requiresConfirmation: boolean;
  proposal: CareerProposalResponse | null;
  language: string | null;
}

export interface CareerTranscribeAudioResponse {
  transcript: string;
  language: string | null;
}

export interface CareerSynthesizeAudioRequest {
  text: string;
}

export interface CareerConfirmationResponse {
  proposalId: string;
  proposalStatus: CareerProposalStatus;
  sessionStatus: CareerSessionStatus;
  sessionVersion: number;
  /** Facts of a job, or entries of another topic that were not on the profile yet. */
  confirmedFacts: number;
}

export interface CareerProfileItemResponse {
  itemId: string;
  category: string;
  fieldKey: string;
  factValue: string;
  confirmationStatus: CareerItemConfirmationStatus;
  originProposalId: string;
  createdAt: string;
  updatedAt: string | null;
}

export type CareerSectionKind = 'education' | 'training' | 'languages' | 'skills';

export interface CareerCreateSectionEntryRequest {
  section: CareerSectionKind;
  entry: string;
}

export interface CareerSectionEntryResponse {
  originProposalId: string;
  section: CareerSectionKind;
  category: string;
  entry: string;
  item: CareerProfileItemResponse;
}

export interface CareerProfileResponse {
  profileId: string;
  status: CareerProfileStatus;
  /** Written by the person, line breaks included. Null when there is none. */
  summary: string | null;
  /** When the summary last changed; the items carry their own dates. */
  updatedAt: string | null;
  items: CareerProfileItemResponse[];
}

/** A background job that creates a PDF resume from the confirmed profile. */
export interface CareerResumeGenerationResponse {
  jobId: string;
  status: 'PENDING' | 'PROCESSING' | 'DONE' | 'FAILED';
  resumeId: string | null;
  resumeVersionId: string | null;
  errorCode: string | null;
  errorDetail: string | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface CareerSubmitTurnRequest {
  message: string;
  expectedSessionVersion: number;
  idempotencyKey: string;
}

export interface CareerConfirmProposalRequest {
  proposalId: string;
  decision: CareerConfirmationDecision;
  expectedSessionVersion: number;
  editedFacts?: Record<string, string>;
}

export interface CareerCancelSessionRequest {
  expectedSessionVersion: number;
}

export type CareerTextImportExperience = Record<CareerFactField, string | null>;

export interface CareerTextImportRequest {
  text: string;
  language: 'en' | 'pt';
  idempotencyKey: string;
}

export interface CareerTextImportResponse {
  importId: string;
  status: 'PENDING_REVIEW' | 'CONFIRMED';
  language: 'en' | 'pt' | null;
  experiences: CareerTextImportExperience[];
  sections: Record<CareerSectionKind, string[]>;
  created: boolean;
}

export interface CareerConfirmTextImportRequest {
  experiences: CareerTextImportExperience[];
  sections: Record<CareerSectionKind, string[]>;
}

export interface CareerConfirmTextImportResponse {
  importId: string;
  status: string;
  confirmedExperiences: number;
  skippedDuplicates: number;
  confirmedFacts: number;
  originProposalIds: string[];
  confirmedSections: number;
  skippedSectionDuplicates: number;
  sectionOriginProposalIds: string[];
  replayed: boolean;
}

export interface CareerResumeImportRequest {
  resumeId: string;
  versionId?: string;
}

export interface CareerResumeImportResponse {
  sessionId: string | null;
  proposalId: string | null;
  created: boolean;
}

export interface CareerUpdateExperienceRequest {
  facts: Record<string, string>;
}

export interface CareerExperienceResponse {
  originProposalId: string;
  items: CareerProfileItemResponse[];
}
