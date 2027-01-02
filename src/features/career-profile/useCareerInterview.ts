import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useAuth } from '@/contexts/useAuth';
import { useLanguage, type TranslationKey } from '@/contexts/LanguageContext';
import { getInterviewDraft, setInterviewDraft } from '@/lib/interview-draft';
import { careerTopic, type CareerTopic } from '@/lib/career-topics';
import { errorText } from '@/lib/server-errors';
import { ApiError } from '@/services/api-errors';
import { CareerTopicUnavailableError } from '@/services/career-profile';
import {
  useCancelCareerSessionMutation,
  useCareerProfileQuery,
  useCareerSessionQuery,
  useConfirmCareerProposalMutation,
  useCreateCareerSessionMutation,
  useRefreshCareerSession,
  useSubmitCareerTurnMutation,
  useTranscribeCareerAudioMutation,
} from '@/features/career-profile/queries';
import type {
  CareerConfirmationDecision,
  CareerMessageRole,
  CareerSessionDetailResponse,
} from '@/types';

export const CAREER_INTERVIEW_MAX_MESSAGE_LENGTH = 4000;

/** The browser stop is the duration control; the server cap is 120 s / 10 MB. */
export const CAREER_VOICE_MAX_RECORD_SECONDS = 120;

export type CareerInterviewActionErrorKind =
  'conflict' | 'agent' | 'auth' | 'generic' | 'input' | 'topic' | 'voice';

export type CareerVoiceStatus = 'ready' | 'unsupported' | 'denied';

/**
 * Recording formats the Python transcribe endpoint accepts, in preference
 * order. The browser default is used when none of these is supported; a
 * format the server rejects surfaces as a correctable input error.
 */
const VOICE_MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

const VOICE_FILENAME_BY_MIME: Record<string, string> = {
  'audio/webm': 'audio.webm',
  'audio/mp4': 'audio.mp4',
  'audio/wav': 'audio.wav',
  'audio/x-wav': 'audio.wav',
  'audio/mpeg': 'audio.mp3',
};

function pickVoiceMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  return VOICE_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
}

function voiceFileName(mimeType: string): string {
  const base = mimeType.split(';')[0].trim();
  return VOICE_FILENAME_BY_MIME[base] ?? 'audio.webm';
}

/**
 * Minimal Web Speech API surface for live transcription. The DOM lib does
 * not declare SpeechRecognition, so only the members this slice uses are
 * typed here instead of pulling in a dependency.
 */
interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function speechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

/** Locale for live transcription: Portugal Portuguese, never Brazilian. */
function liveTranscriptionLocale(sessionLanguage: string | null): string {
  return sessionLanguage === 'pt' ? 'pt-PT' : 'en-US';
}

export interface CareerInterviewActionError {
  kind: CareerInterviewActionErrorKind;
  message: string;
  /** The answer was not saved and can be sent again. */
  canResend?: boolean;
}

export interface CareerThreadMessage {
  id: string;
  role: CareerMessageRole;
  content: string;
  /** Set on the opening question, which this page asks, not the server. */
  openingKey?: TranslationKey;
  createdAt: string | null;
}

/**
 * The messages of one session in order. The server waits for the person to
 * speak first, so the opening question is added here. An imported job has a
 * proposal and no conversation, and gets none.
 */
function threadOf(
  detail: CareerSessionDetailResponse,
  openingKey: TranslationKey,
): CareerThreadMessage[] {
  const messages: CareerThreadMessage[] = [...detail.messages]
    .sort((a, b) => a.sequence - b.sequence)
    .map(({ messageId, role, content, createdAt }) => ({
      id: messageId,
      role,
      content,
      createdAt,
    }));
  const isUnanswered =
    messages.length === 0 &&
    !detail.pendingProposal &&
    (detail.status === 'NOT_STARTED' || detail.status === 'IN_PROGRESS');
  if (isUnanswered || messages[0]?.role === 'USER') {
    messages.unshift({
      id: `opening-${detail.sessionId}`,
      role: 'AGENT',
      content: '',
      openingKey,
      createdAt: null,
    });
  }
  return messages;
}

/** The last answer sent per session, until the server is known to have it. */
export type PendingSends = Map<string, { key: string; text: string }>;

interface CareerInterviewOptions {
  /** An existing interview to open. It decides the topic itself. */
  initialSessionId: string | null;
  /** What to talk about when there is no interview to open. */
  initialTopic: CareerTopic;
  /** Outlives this interview, so a retry after changing topic keeps its key. */
  pendingSends: RefObject<PendingSends>;
  /** The next interview on the same topic took over this conversation. */
  onContinue: (topic: CareerTopic) => void;
}

function classifyError(error: unknown): CareerInterviewActionErrorKind {
  if (error instanceof CareerTopicUnavailableError) return 'topic';
  if (error instanceof ApiError) {
    if (error.status === 409) return 'conflict';
    if (error.status === 502 || error.status === 503) return 'agent';
    if (error.status === 401) return 'auth';
  }
  return 'generic';
}

/**
 * Shared interview orchestration for the career profile interview.
 * One hook serves both the web split-screen layout (slice 3) and the mobile
 * chat-first layout (slice 4): conversation state, session version tracking,
 * idempotency keys, and the confirmation flow never fork by device.
 *
 * Session detail is the single source of truth: every mutation invalidates
 * the session query, and the UI reads messages, the pending proposal, and
 * the session version from the refetched detail. Turn responses are never
 * merged locally because they carry no facts map.
 *
 * The server keeps one session per job or other topic. Adding another opens
 * the next session, and the earlier messages stay on screen above it.
 *
 * One use of this hook stays on one topic: another topic is another use.
 */
export function useCareerInterview({
  initialSessionId,
  initialTopic,
  pendingSends,
  onContinue,
}: CareerInterviewOptions) {
  // A resume import lands here with ?sessionId= so the interview opens
  // the import session (zero messages, pending proposal) instead of
  // starting a fresh session. Without the parameter the page starts a
  // session on mount, or returns to the open one on that topic.
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId);
  const userId = useAuth().user?.id;
  const { t } = useLanguage();
  const [draft, setDraftState] = useState<string>(() =>
    getInterviewDraft(userId, initialSessionId),
  );
  // The profile already had everything that was confirmed in this session.
  const [unchangedSessionId, setUnchangedSessionId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<CareerInterviewActionError | null>(null);
  const [sendingText, setSendingText] = useState<string | null>(null);
  const [history, setHistory] = useState<CareerThreadMessage[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  // True while the browser speech recognizer is feeding interim results
  // into the draft. False when the browser has no SpeechRecognition: the
  // recording still works, the transcript just lands after stop.
  const [isLiveTranscribing, setIsLiveTranscribing] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<CareerVoiceStatus>(() =>
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function' &&
    typeof MediaRecorder !== 'undefined'
      ? 'ready'
      : 'unsupported',
  );

  const isDeliveringRef = useRef(false);
  const startAttemptedRef = useRef(false);

  // False once the page is gone, for example because another account took
  // over. Audio that arrives later must not be recorded or sent.
  const isMountedRef = useRef(true);

  // Live transcription pieces. The recognizer is separate from the
  // MediaRecorder: it only fills the draft while recording, and the
  // provider transcript still replaces the draft on stop.
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  // Draft text as it stood when recording started. Live results are
  // always rendered as base plus live text, so a new interim result
  // replaces the previous one instead of appending to it.
  const liveBaseRef = useRef('');
  const recognitionErrorRef = useRef(false);
  const isRecordingRef = useRef(false);

  // Voice recording pieces. The MediaRecorder lives here, in the hook,
  // because the composer is presentational: props in, callbacks out.
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recorderStreamRef = useRef<MediaStream | null>(null);
  const recorderChunksRef = useRef<Blob[]>([]);
  const recordingElapsedTimerRef = useRef<number | null>(null);
  const recordingStopTimerRef = useRef<number | null>(null);
  const sessionQuery = useCareerSessionQuery(sessionId);
  const profileQuery = useCareerProfileQuery();

  const startMutation = useCreateCareerSessionMutation();
  const refreshSession = useRefreshCareerSession(sessionId ?? '');
  const submitMutation = useSubmitCareerTurnMutation(sessionId ?? '');
  const confirmMutation = useConfirmCareerProposalMutation(sessionId ?? '');
  const cancelMutation = useCancelCareerSessionMutation(sessionId ?? '');
  const transcribeMutation = useTranscribeCareerAudioMutation(sessionId ?? '');

  // Keep the latest mutate function in a ref so the recorder's onstop
  // handler below always calls the current mutation without depending on
  // mutation object identity.
  const transcribeMutateRef = useRef(transcribeMutation.mutate);
  transcribeMutateRef.current = transcribeMutation.mutate;

  // Keep the latest mutate function in a ref so the mount effect below
  // runs exactly once without depending on mutation object identity.
  const startMutateRef = useRef(startMutation.mutate);
  startMutateRef.current = startMutation.mutate;

  // A failure to open the next session is reported above the thread instead.
  const startError = sessionId === null ? startMutation.error : null;
  const isStarting = startMutation.isPending && sessionId === null;

  const startSession = useCallback(() => {
    setActionError(null);
    startMutateRef.current(initialTopic.topic, {
      onSuccess: (session) => {
        setDraftState(getInterviewDraft(userId, session.sessionId));
        setSessionId(session.sessionId);
      },
    });
  }, [initialTopic, userId]);

  useEffect(() => {
    if (startAttemptedRef.current || initialSessionId) return;
    // Deferred, because StrictMode mounts twice in development: the first
    // mount would send the request and never hear the answer.
    const timer = window.setTimeout(() => {
      startAttemptedRef.current = true;
      startSession();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [startSession, initialSessionId]);

  const detail: CareerSessionDetailResponse | undefined = sessionQuery.data;
  const topic = detail ? careerTopic(detail.topic) : initialTopic;
  const sessionVersion = detail?.sessionVersion ?? 0;
  const status = detail?.status ?? 'NOT_STARTED';
  const isTerminal = status === 'COMPLETED' || status === 'CANCELLED';
  const pendingProposal =
    detail?.pendingProposal && detail.pendingProposal.confirmationStatus === 'PENDING'
      ? detail.pendingProposal
      : null;
  const isSending = sendingText !== null;
  const openingKey = history.length > 0 ? topic.openingNext : topic.opening;
  const messages = useMemo(
    () => [...history, ...(detail ? threadOf(detail, openingKey) : [])],
    [history, detail, openingKey],
  );
  const isConfirming = confirmMutation.isPending;
  const isCancelling = cancelMutation.isPending;

  const setDraft = useCallback(
    (value: string) => {
      setDraftState(value);
      setInterviewDraft(userId, sessionId, value);
    },
    [userId, sessionId],
  );

  const clearDraft = useCallback(() => setDraft(''), [setDraft]);

  const refetchSession = sessionQuery.refetch;
  const reportError = useCallback(
    (error: unknown, fallbackMessage: string, canResend = false) => {
      const kind = classifyError(error);
      if (kind === 'conflict') {
        void refetchSession();
      }
      setActionError({
        kind,
        message:
          error instanceof Error
            ? errorText(error, t, 'careerInterview.sessionErrorDescription')
            : fallbackMessage,
        canResend,
      });
    },
    [refetchSession, t],
  );

  const clearRecordingTimers = useCallback(() => {
    if (recordingElapsedTimerRef.current !== null) {
      window.clearInterval(recordingElapsedTimerRef.current);
      recordingElapsedTimerRef.current = null;
    }
    if (recordingStopTimerRef.current !== null) {
      window.clearTimeout(recordingStopTimerRef.current);
      recordingStopTimerRef.current = null;
    }
  }, []);

  /**
   * Stops live transcription, if any. Never throws and never reports an
   * error: a recognizer that cannot run is a silent fallback to the
   * transcript-after-stop behavior.
   */
  const stopLiveTranscription = useCallback(() => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    setIsLiveTranscribing(false);
    if (!recognition) return;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    try {
      recognition.stop();
    } catch {
      // Already stopped; nothing to do.
    }
  }, []);

  /**
   * Starts browser speech recognition so the draft fills while the user
   * speaks. Interim results included: each result rebuilds the draft as
   * the text captured at recording start plus the live transcript, so a
   * corrected interim result replaces the previous guess instead of
   * appending to it. Any failure is silent: the provider transcript on
   * stop is still the source of truth and still lands in the draft.
   */
  const startLiveTranscription = useCallback(
    (sessionLanguage: string | null) => {
      const Recognition = speechRecognitionConstructor();
      if (!Recognition) return;
      try {
        const recognition = new Recognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = liveTranscriptionLocale(sessionLanguage);
        recognitionErrorRef.current = false;
        recognition.onresult = (event) => {
          let liveText = '';
          for (let i = 0; i < event.results.length; i += 1) {
            const result = event.results[i];
            if (result && result.length > 0) {
              liveText += result[0].transcript;
            }
          }
          const base = liveBaseRef.current;
          const combined = base && liveText ? `${base} ${liveText}` : `${base}${liveText}`;
          setDraft(combined.slice(0, CAREER_INTERVIEW_MAX_MESSAGE_LENGTH));
        };
        // A failed recognizer must not spin: an error ends the attempt
        // instead of restarting it, and the recording carries on.
        recognition.onerror = () => {
          recognitionErrorRef.current = true;
        };
        recognition.onend = () => {
          if (!isRecordingRef.current || recognitionErrorRef.current) {
            setIsLiveTranscribing(false);
            return;
          }
          // Chrome can end recognition after a pause even with
          // continuous mode on, so restart it while still recording.
          try {
            recognitionErrorRef.current = false;
            recognition.start();
          } catch {
            setIsLiveTranscribing(false);
          }
        };
        recognitionRef.current = recognition;
        recognition.start();
        setIsLiveTranscribing(true);
      } catch {
        // SpeechRecognition unavailable or refused: silent fallback.
        recognitionRef.current = null;
        setIsLiveTranscribing(false);
      }
    },
    [setDraft],
  );

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;
    clearRecordingTimers();
    stopLiveTranscription();
    isRecordingRef.current = false;
    if (!recorder) {
      setIsRecording(false);
      return;
    }
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
    setIsRecording(false);
  }, [clearRecordingTimers, stopLiveTranscription]);

  const startRecording = useCallback(() => {
    if (!sessionId || isTerminal || isRecording || transcribeMutation.isPending) return;
    if (voiceStatus !== 'ready') return;
    setActionError(null);
    const mimeType = pickVoiceMimeType();
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (!isMountedRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        recorderChunksRef.current = [];
        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);
        recorderRef.current = recorder;
        recorderStreamRef.current = stream;
        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            recorderChunksRef.current.push(event.data);
          }
        };
        recorder.onstop = () => {
          const chunks = recorderChunksRef.current;
          recorderChunksRef.current = [];
          // Bare container type only: the transcribe endpoint matches
          // the part Content-Type against a bare allowlist
          // (audio/webm, audio/mp4, audio/mpeg, audio/wav), so the
          // codec parameter MediaRecorder reports
          // (audio/webm;codecs=opus) must not reach the server.
          const type = (mimeType ?? chunks[0]?.type ?? 'audio/webm').split(';')[0].trim();
          const audio = new Blob(chunks, { type });
          recorderStreamRef.current?.getTracks().forEach((track) => track.stop());
          recorderStreamRef.current = null;
          recorderRef.current = null;
          if (audio.size === 0) {
            setActionError({ kind: 'voice', message: '' });
            return;
          }
          transcribeMutateRef.current(
            { audio, filename: voiceFileName(type) },
            {
              onSuccess: (data) => {
                const transcript = data.transcript.trim();
                if (!transcript) {
                  // Distinct repair prompt: ask the candidate to repeat,
                  // not the generic extraction-failure text.
                  setActionError({ kind: 'voice', message: '' });
                  return;
                }
                setDraft(transcript.slice(0, CAREER_INTERVIEW_MAX_MESSAGE_LENGTH));
                setActionError(null);
              },
              onError: (error) => {
                // A 400 from the transcribe proxy is a browser-input
                // problem (empty, unsupported, or oversize audio), so it
                // is a correctable input error, not an agent failure.
                if (error instanceof ApiError && error.status === 400) {
                  setActionError({ kind: 'input', message: error.message });
                  return;
                }
                reportError(error, 'Unable to transcribe audio.');
              },
            },
          );
        };
        recorder.start();
        liveBaseRef.current = draft;
        isRecordingRef.current = true;
        setRecordingSeconds(0);
        setIsRecording(true);
        startLiveTranscription(detail?.language ?? null);
        recordingElapsedTimerRef.current = window.setInterval(() => {
          setRecordingSeconds((seconds) => seconds + 1);
        }, 1000);
        recordingStopTimerRef.current = window.setTimeout(() => {
          stopRecording();
        }, CAREER_VOICE_MAX_RECORD_SECONDS * 1000);
      })
      .catch((error: unknown) => {
        if (
          error instanceof DOMException &&
          (error.name === 'NotAllowedError' || error.name === 'SecurityError')
        ) {
          setVoiceStatus('denied');
        } else if (
          error instanceof DOMException &&
          (error.name === 'NotFoundError' || error.name === 'OverconstrainedError')
        ) {
          setVoiceStatus('unsupported');
        } else {
          reportError(error, 'Unable to start recording.');
        }
      });
  }, [
    sessionId,
    isTerminal,
    isRecording,
    transcribeMutation.isPending,
    voiceStatus,
    reportError,
    setDraft,
    stopRecording,
    startLiveTranscription,
    draft,
    detail,
  ]);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  // Never leave a recorder, a recognizer, or a stream behind.
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearRecordingTimers();
      stopLiveTranscription();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
      }
      recorderStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [clearRecordingTimers, stopLiveTranscription]);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || !sessionId || !detail || isTerminal || isDeliveringRef.current) return;
      // One idempotency key per answer, kept across retries of the same
      // text. A changed text is a new intent and gets a fresh key.
      const sends = pendingSends.current;
      const pending = sends.get(sessionId);
      const key = pending?.text === message ? pending.key : crypto.randomUUID();
      sends.set(sessionId, { key, text: message });
      isDeliveringRef.current = true;
      setActionError(null);
      setSendingText(message);

      let failure: unknown = null;
      try {
        await submitMutation.mutateAsync({
          message,
          expectedSessionVersion: sessionVersion,
          idempotencyKey: key,
        });
      } catch (error) {
        failure = error ?? new Error('Unable to send message.');
      }
      if (!isMountedRef.current) {
        // The page is gone. A sent answer must not come back as a draft.
        if (!failure) {
          sends.delete(sessionId);
          if (getInterviewDraft(userId, sessionId).trim() === message) {
            setInterviewDraft(userId, sessionId, '');
          }
        }
        return;
      }

      const latest = await refreshSession().catch(() => null);
      if (!isMountedRef.current) return;
      // The reply can get lost after the server saved the answer.
      const lastAnswer = latest?.messages
        .filter((one) => one.role === 'USER')
        .sort((a, b) => b.sequence - a.sequence)[0];
      const savedAnyway =
        latest !== null &&
        latest.sessionVersion > sessionVersion &&
        lastAnswer?.content === message;
      if (!failure || savedAnyway) {
        sends.delete(sessionId);
        clearDraft();
        if (!latest) void refetchSession();
      } else {
        reportError(failure, 'Unable to send message.', true);
      }
      isDeliveringRef.current = false;
      setSendingText(null);
    },
    [
      sessionId,
      detail,
      isTerminal,
      submitMutation,
      sessionVersion,
      refreshSession,
      refetchSession,
      clearDraft,
      reportError,
      userId,
      pendingSends,
    ],
  );

  const confirmProposal = useCallback(
    (
      proposalId: string,
      decision: CareerConfirmationDecision,
      editedFacts?: Record<string, string>,
    ) => {
      if (!sessionId || confirmMutation.isPending) return;
      setActionError(null);
      confirmMutation.mutate(
        { proposalId, decision, expectedSessionVersion: sessionVersion, editedFacts },
        {
          onSuccess: (result) => {
            setActionError(null);
            if (topic.section && decision !== 'REJECT' && result.confirmedFacts === 0) {
              setUnchangedSessionId(sessionId);
            }
          },
          onError: (error) => reportError(error, 'Unable to confirm proposal.'),
        },
      );
    },
    [sessionId, confirmMutation, sessionVersion, reportError, topic],
  );

  const cancelSession = useCallback(() => {
    if (!sessionId || cancelMutation.isPending) return;
    setActionError(null);
    cancelMutation.mutate(
      { expectedSessionVersion: sessionVersion },
      {
        onError: (error) => reportError(error, 'Unable to cancel interview.'),
      },
    );
  }, [sessionId, cancelMutation, sessionVersion, reportError]);

  const retryStart = useCallback(() => {
    startAttemptedRef.current = false;
    startSession();
  }, [startSession]);

  /** Opens the next session on the same topic once this one is over. */
  const startNext = useCallback(() => {
    if (!detail || !isTerminal || startMutation.isPending) return;
    setActionError(null);
    startMutateRef.current(topic.topic, {
      onSuccess: (session) => {
        // A cancelled conversation was discarded; a finished one stays.
        setHistory((earlier) =>
          detail.status === 'COMPLETED' ? [...earlier, ...threadOf(detail, openingKey)] : [],
        );
        // What was typed before a cancelled interview ended moves on with it.
        const next = draft || getInterviewDraft(userId, session.sessionId);
        setInterviewDraft(userId, detail.sessionId, '');
        setInterviewDraft(userId, session.sessionId, next);
        setDraftState(next);
        // The address may name the finished session. Without this, a reload
        // would go back to it.
        startAttemptedRef.current = true;
        onContinue(topic);
        setSessionId(session.sessionId);
      },
      onError: (error) => reportError(error, 'Unable to start the interview.'),
    });
  }, [
    detail,
    isTerminal,
    startMutation.isPending,
    openingKey,
    topic,
    draft,
    userId,
    onContinue,
    reportError,
  ]);

  return {
    sessionId,
    topic,
    isUnchanged: sessionId !== null && unchangedSessionId === sessionId,
    detail,
    messages,
    status,
    isTerminal,
    pendingProposal,
    profile: profileQuery.data,
    isProfileLoading: profileQuery.isLoading,
    isStarting,
    startError,
    retryStart,
    startNext,
    isStartingNext: startMutation.isPending && sessionId !== null,
    draft,
    setDraft,
    send,
    isSending,
    sendingText,
    isRecording,
    recordingSeconds,
    isLiveTranscribing,
    isTranscribing: transcribeMutation.isPending,
    voiceStatus,
    toggleRecording,
    confirmProposal,
    isConfirming,
    cancelSession,
    isCancelling,
    actionError,
    clearActionError: () => setActionError(null),
    isSessionLoading: sessionQuery.isLoading,
    refetchSession: () => void sessionQuery.refetch(),
  };
}
