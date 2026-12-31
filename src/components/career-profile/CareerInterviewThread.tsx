import { useEffect, useRef, type ReactNode } from 'react';
import { Bot, Loader2, Square, Volume2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { CareerEntryProposalCard } from '@/components/career-profile/CareerEntryProposalCard';
import { CareerProposalCard } from '@/components/career-profile/CareerProposalCard';
import { useLanguage } from '@/contexts/LanguageContext';
import type { CareerTopic } from '@/lib/career-topics';
import type { CareerThreadMessage } from '@/features/career-profile/useCareerInterview';
import type { ReplyPlayback } from '@/features/career-profile/useReplyPlayback';
import type { CareerConfirmationDecision, CareerProposalResponse } from '@/types';

interface CareerInterviewThreadProps {
  topic: CareerTopic;
  /** The account holder's name; null when the account has none. */
  userName: string | null;
  messages: CareerThreadMessage[];
  /** The answer on its way to the server, shown until the thread has it. */
  sendingText: string | null;
  pendingProposal: CareerProposalResponse | null;
  isConfirming: boolean;
  onConfirm: (
    proposalId: string,
    decision: CareerConfirmationDecision,
    editedFacts?: Record<string, string>,
  ) => void;
  playback: ReplyPlayback | null;
  onListen: (messageId: string, text: string) => void;
  /** What to do next, once the interview is over. */
  children?: ReactNode;
}

export function CareerInterviewThread({
  topic,
  userName,
  messages,
  sendingText,
  pendingProposal,
  isConfirming,
  onConfirm,
  playback,
  onListen,
  children,
}: CareerInterviewThreadProps) {
  const { language, t } = useLanguage();
  // Without a name, the letter follows the label shown beside it.
  const userInitial = (userName || t('careerInterview.youLabel')).charAt(0).toUpperCase();
  const scrollRef = useRef<HTMLDivElement>(null);
  const isOver = Boolean(children);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [messages.length, sendingText, pendingProposal?.proposalId, isOver]);

  const renderMessage = (
    id: string,
    isUser: boolean,
    text: string,
    createdAt: string | null,
  ) => {
    const listening = playback?.messageId === id ? playback.status : null;
    return (
      <div key={id} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
        <Avatar>
          <AvatarFallback
            className={
              isUser
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-secondary-foreground'
            }
          >
            {isUser ? userInitial : <Bot className="h-5 w-5" />}
          </AvatarFallback>
        </Avatar>
        <div className={`min-w-0 flex-1 ${isUser ? 'text-right' : ''}`}>
          <div className={`flex items-center gap-2 ${isUser ? 'justify-end' : ''}`}>
            <span className="text-sm font-medium">
              {isUser ? t('careerInterview.youLabel') : t('careerInterview.agentLabel')}
            </span>
            {createdAt ? (
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(createdAt), {
                  addSuffix: true,
                  locale: language === 'pt' ? pt : undefined,
                })}
              </span>
            ) : null}
          </div>
          <div
            className={`mt-1 inline-block max-w-full whitespace-pre-line break-words rounded-lg px-3 py-2 text-left text-sm ${
              isUser ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
            }`}
          >
            {text}
          </div>
          {!isUser ? (
            <div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 px-2 text-xs text-muted-foreground"
                onClick={() => onListen(id, text)}
              >
                {listening === 'loading' ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : listening === 'playing' ? (
                  <Square className="mr-1.5 h-3.5 w-3.5" />
                ) : (
                  <Volume2 className="mr-1.5 h-3.5 w-3.5" />
                )}
                {listening ? t('careerInterview.stopListening') : t('careerInterview.listen')}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div ref={scrollRef} className="max-h-[60dvh] space-y-4 overflow-y-auto pr-1">
      {messages.map((message) =>
        renderMessage(
          message.id,
          message.role === 'USER',
          message.openingKey ? t(message.openingKey) : message.content,
          message.createdAt,
        ),
      )}
      {sendingText !== null ? (
        <>
          {renderMessage('sending', true, sendingText, null)}
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('careerInterview.agentTyping')}
          </p>
        </>
      ) : null}
      {/* Nothing can be said while a proposal is open, so it is always last. */}
      {pendingProposal && topic.section ? (
        <CareerEntryProposalCard
          key={pendingProposal.proposalId}
          topic={topic}
          proposal={pendingProposal}
          isConfirming={isConfirming}
          onConfirm={onConfirm}
        />
      ) : pendingProposal ? (
        <CareerProposalCard
          key={pendingProposal.proposalId}
          proposal={pendingProposal}
          isConfirming={isConfirming}
          onConfirm={onConfirm}
        />
      ) : null}
      {children}
    </div>
  );
}
