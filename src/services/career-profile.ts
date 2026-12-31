import { apiClient } from './api';
import { buildApiUrl } from './api-config';
import { parseApiError, throwApiError } from './api-errors';
import { sessionService } from './session';
import type {
  CareerCancelSessionRequest,
  CareerConfirmationResponse,
  CareerConfirmProposalRequest,
  CareerConfirmTextImportRequest,
  CareerConfirmTextImportResponse,
  CareerCreateSectionEntryRequest,
  CareerExperienceResponse,
  CareerInterviewTopic,
  CareerProfileResponse,
  CareerResumeGenerationResponse,
  CareerResumeImportRequest,
  CareerResumeImportResponse,
  CareerSectionEntryResponse,
  CareerSessionDetailResponse,
  CareerSessionResponse,
  CareerSubmitTurnRequest,
  CareerSynthesizeAudioRequest,
  CareerTextImportRequest,
  CareerTextImportResponse,
  CareerTranscribeAudioResponse,
  CareerTurnResponse,
  CareerUpdateExperienceRequest,
} from '@/types';

/** The server answered with an interview about something else. */
export class CareerTopicUnavailableError extends Error {}

export const careerProfileService = {
  /**
   * Returns the open interview on this topic, or a new one. A server that
   * predates topics ignores the request body and answers with the job
   * interview, which must not be shown as anything else.
   */
  async createSession(topic: CareerInterviewTopic): Promise<CareerSessionResponse> {
    if (topic === 'WORK_EXPERIENCE') {
      return apiClient.post<CareerSessionResponse>('/career-profile/sessions');
    }
    const session = await apiClient.post<CareerSessionResponse>('/career-profile/sessions', {
      topic,
    });
    if (session.topic !== topic) {
      throw new CareerTopicUnavailableError(`No interview about ${topic}`);
    }
    return session;
  },

  async getSession(sessionId: string): Promise<CareerSessionDetailResponse> {
    return apiClient.get<CareerSessionDetailResponse>(`/career-profile/sessions/${sessionId}`);
  },

  async submitTurn(sessionId: string, request: CareerSubmitTurnRequest): Promise<CareerTurnResponse> {
    return apiClient.post<CareerTurnResponse>(`/career-profile/sessions/${sessionId}/messages`, request);
  },

  async confirmProposal(
    sessionId: string,
    request: CareerConfirmProposalRequest,
  ): Promise<CareerConfirmationResponse> {
    return apiClient.post<CareerConfirmationResponse>(
      `/career-profile/sessions/${sessionId}/confirmations`,
      request,
    );
  },

  async cancelSession(sessionId: string, request: CareerCancelSessionRequest): Promise<CareerSessionResponse> {
    return apiClient.post<CareerSessionResponse>(`/career-profile/sessions/${sessionId}/cancel`, request);
  },

  async getProfile(): Promise<CareerProfileResponse> {
    return apiClient.get<CareerProfileResponse>('/career-profile');
  },

  /** Null clears the summary. */
  async updateSummary(summary: string | null): Promise<CareerProfileResponse> {
    return apiClient.put<CareerProfileResponse>('/career-profile/summary', { summary });
  },

  /** Returns the running job when there is one, instead of a second one. */
  async generateResume(language: 'en' | 'pt'): Promise<CareerResumeGenerationResponse> {
    return apiClient.post<CareerResumeGenerationResponse>('/career-profile/resume', { language });
  },

  async getResumeGeneration(jobId: string): Promise<CareerResumeGenerationResponse> {
    return apiClient.get<CareerResumeGenerationResponse>(
      `/career-profile/resume/generations/${jobId}`,
    );
  },

  async importFromResume(
    request: CareerResumeImportRequest,
  ): Promise<CareerResumeImportResponse> {
    return apiClient.post<CareerResumeImportResponse>('/career-profile/imports', request);
  },

  async importText(request: CareerTextImportRequest): Promise<CareerTextImportResponse> {
    return apiClient.post<CareerTextImportResponse>('/career-profile/import/text', request);
  },

  async confirmTextImport(
    importId: string,
    request: CareerConfirmTextImportRequest,
  ): Promise<CareerConfirmTextImportResponse> {
    return apiClient.post<CareerConfirmTextImportResponse>(
      `/career-profile/import/text/${importId}/confirmations`,
      request,
    );
  },

  async updateExperience(
    originProposalId: string,
    request: CareerUpdateExperienceRequest,
  ): Promise<CareerExperienceResponse> {
    return apiClient.patch<CareerExperienceResponse>(
      `/career-profile/experiences/${originProposalId}`,
      request,
    );
  },

  async deleteExperience(originProposalId: string): Promise<void> {
    return apiClient.delete<void>(`/career-profile/experiences/${originProposalId}`);
  },

  async createSectionEntry(
    request: CareerCreateSectionEntryRequest,
  ): Promise<CareerSectionEntryResponse> {
    return apiClient.post<CareerSectionEntryResponse>('/career-profile/sections', request);
  },

  async updateSectionEntry(
    originProposalId: string,
    entry: string,
  ): Promise<CareerSectionEntryResponse> {
    return apiClient.patch<CareerSectionEntryResponse>(
      `/career-profile/sections/${originProposalId}`,
      { entry },
    );
  },

  async deleteSectionEntry(originProposalId: string): Promise<void> {
    return apiClient.delete<void>(`/career-profile/sections/${originProposalId}`);
  },

  async transcribeAudio(
    sessionId: string,
    audio: Blob,
    filename: string,
  ): Promise<CareerTranscribeAudioResponse> {
    const formData = new FormData();
    formData.append('audio', audio, filename);
    return apiClient.post<CareerTranscribeAudioResponse>(
      `/career-profile/sessions/${sessionId}/audio/transcribe`,
      formData,
    );
  },

  /**
   * Synthesizes one assistant reply as speech. The shared apiClient parses
   * every response as JSON, so it cannot return audio bytes; this is a small
   * binary fetch for the synthesize proxy only. The caller owns playback and
   * treats any failure as best effort: the text reply stays on screen.
   */
  async synthesizeAudio(
    sessionId: string,
    request: CareerSynthesizeAudioRequest,
  ): Promise<ArrayBuffer> {
    const token = sessionService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'audio/wav, audio/mpeg',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const response = await fetch(
      buildApiUrl(`/career-profile/sessions/${sessionId}/audio/synthesize`),
      {
        method: 'POST',
        headers,
        body: JSON.stringify(request),
      },
    );
    if (!response.ok) {
      const errorData = await parseApiError(
        response,
        `/career-profile/sessions/${sessionId}/audio/synthesize`,
      );
      throwApiError(response, errorData, token);
    }
    return response.arrayBuffer();
  },
};
