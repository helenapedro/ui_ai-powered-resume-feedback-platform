import { useCallback, useEffect, useRef, useState } from 'react';
import { careerProfileService } from '@/services/career-profile';

/** The server refuses longer texts. */
const MAX_TEXT_LENGTH = 4000;

/**
 * A moment of silence, played inside the click. Safari only allows sound
 * that a click started, and by the time the speech arrives the click is over;
 * the same audio element stays allowed.
 */
const SILENCE =
  'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==';

/** Read from the bytes: the server has labelled WAV speech as audio/mpeg. */
function audioType(bytes: ArrayBuffer): string {
  const start = new Uint8Array(bytes.slice(0, 4));
  return String.fromCharCode(...start) === 'RIFF' ? 'audio/wav' : 'audio/mpeg';
}

export interface ReplyPlayback {
  messageId: string;
  status: 'loading' | 'playing';
}

/**
 * Speaks one message when the person asks for it. Nothing plays by itself.
 * Speech already fetched is kept while the page is open, so listening again
 * costs nothing.
 */
export function useReplyPlayback(sessionId: string | null, onError: () => void) {
  const [playback, setPlayback] = useState<ReplyPlayback | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlsRef = useRef(new Map<string, string>());
  // Tells a request that was stopped or replaced from the current one.
  const requestRef = useRef(0);
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const stop = useCallback(() => {
    requestRef.current += 1;
    audioRef.current?.pause();
    setPlayback(null);
  }, []);

  const toggle = useCallback(
    async (messageId: string, text: string) => {
      const wasActive = playback?.messageId === messageId;
      stop();
      if (wasActive || !sessionId || !text) return;

      const request = requestRef.current;
      const isCurrent = () => requestRef.current === request;
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.onended = null;
      audio.onerror = null;
      try {
        let url = urlsRef.current.get(messageId);
        if (!url) {
          setPlayback({ messageId, status: 'loading' });
          audio.src = SILENCE;
          void Promise.resolve(audio.play()).catch(() => undefined);
          const bytes = await careerProfileService.synthesizeAudio(sessionId, {
            text: text.slice(0, MAX_TEXT_LENGTH),
          });
          if (!isCurrent()) return;
          url = URL.createObjectURL(new Blob([bytes], { type: audioType(bytes) }));
          urlsRef.current.set(messageId, url);
        }
        audio.src = url;
        audio.onended = () => {
          if (isCurrent()) stop();
        };
        setPlayback({ messageId, status: 'playing' });
        await audio.play();
      } catch {
        if (!isCurrent()) return;
        stop();
        onErrorRef.current();
      }
    },
    [playback, sessionId, stop],
  );

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      requestRef.current += 1;
      audioRef.current?.pause();
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  return { playback, toggle, stop };
}
