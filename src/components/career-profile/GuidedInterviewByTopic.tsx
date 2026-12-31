import { useCallback, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CareerTopicPicker } from '@/components/career-profile/CareerTopicPicker';
import { GuidedInterview } from '@/components/career-profile/GuidedInterview';
import { useCareerSessionQuery } from '@/features/career-profile/queries';
import type { PendingSends } from '@/features/career-profile/useCareerInterview';
import {
  careerTopic,
  careerTopicFromAddress,
  guidedInterviewParams,
  type CareerTopic,
} from '@/lib/career-topics';

/**
 * The guided interview and the choice of what it is about. The address holds
 * the choice, or the session of a link, which knows its own topic. Each topic
 * is a separate interview on the server and gets its own GuidedInterview, so
 * nothing typed or received for one can reach another.
 */
export function GuidedInterviewByTopic() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionId = searchParams.get('sessionId');
  const addressTopic = careerTopicFromAddress(searchParams.get('topic'));
  const linkedSession = useCareerSessionQuery(sessionId).data;
  const topic = !sessionId ? addressTopic : linkedSession ? careerTopic(linkedSession.topic) : null;

  const [isBusy, setIsBusy] = useState(false);
  const pendingSends = useRef<PendingSends>(new Map());

  // Another address is another interview, except when the open one moved on
  // to the next session and corrected the address itself.
  const address = sessionId ? `session:${sessionId}` : `topic:${addressTopic.topic}`;
  const [shown, setShown] = useState({ address, key: 0 });
  const [continuedAt, setContinuedAt] = useState<string | null>(null);
  if (shown.address !== address) {
    setShown({ address, key: continuedAt === address ? shown.key : shown.key + 1 });
    setContinuedAt(null);
  }

  const continueOn = useCallback(
    (next: CareerTopic) => {
      setContinuedAt(`topic:${next.topic}`);
      setSearchParams(guidedInterviewParams(next), { replace: true });
    },
    [setSearchParams],
  );

  return (
    <>
      <CareerTopicPicker
        value={topic}
        disabled={isBusy}
        onChange={(next) => {
          if (next !== topic) setSearchParams(guidedInterviewParams(next));
        }}
      />
      <GuidedInterview
        key={shown.key}
        initialSessionId={sessionId}
        initialTopic={addressTopic}
        pendingSends={pendingSends}
        onContinue={continueOn}
        onBusyChange={setIsBusy}
      />
    </>
  );
}
