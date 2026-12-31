import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  entryLines,
  isDeclined,
  MAX_TOPIC_ENTRIES,
  MAX_TOPIC_ENTRY_LENGTH,
  type CareerTopic,
} from '@/lib/career-topics';
import type { CareerConfirmationDecision, CareerProposalResponse } from '@/types';

const FIELD_ID = 'career-entry-proposal';

interface CareerEntryProposalCardProps {
  topic: CareerTopic;
  proposal: CareerProposalResponse;
  isConfirming: boolean;
  onConfirm: (
    proposalId: string,
    decision: CareerConfirmationDecision,
    editedFacts?: Record<string, string>,
  ) => void;
}

/**
 * The review of education, training, languages, or skills. Only the entry is
 * saved, one per line; the parts it was made of are shown to check it.
 */
export function CareerEntryProposalCard({
  topic,
  proposal,
  isConfirming,
  onConfirm,
}: CareerEntryProposalCardProps) {
  const { t } = useLanguage();
  const proposed = entryLines(proposal.facts.entry);
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(() => proposed.join('\n'));
  const lines = entryLines(text);
  const isTooMany = lines.length > MAX_TOPIC_ENTRIES;
  const parts = topic.fields.filter(({ key }) => key !== 'entry');

  return (
    <Card className="border-primary/40">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{t('careerInterview.proposalTitle')}</CardTitle>
        <p className="text-sm text-muted-foreground">{t('careerTopic.proposalDescription')}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        {isEditing ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor={FIELD_ID}>{t(topic.label)}</Label>
              {topic.hasSeveralEntries ? (
                <Textarea
                  id={FIELD_ID}
                  autoFocus
                  value={text}
                  maxLength={MAX_TOPIC_ENTRY_LENGTH}
                  aria-describedby={`${FIELD_ID}-hint`}
                  onChange={(event) => setText(event.target.value)}
                  className="min-h-[120px]"
                />
              ) : (
                <Input
                  id={FIELD_ID}
                  autoFocus
                  value={text}
                  maxLength={MAX_TOPIC_ENTRY_LENGTH}
                  aria-describedby={`${FIELD_ID}-hint`}
                  onChange={(event) => setText(event.target.value)}
                />
              )}
            </div>
            <p
              id={`${FIELD_ID}-hint`}
              className={`text-xs ${isTooMany ? 'text-destructive' : 'text-muted-foreground'}`}
            >
              {isTooMany
                ? t('careerTopic.tooMany', { count: MAX_TOPIC_ENTRIES })
                : t(
                    topic.hasSeveralEntries
                      ? 'careerTopic.editLinesHint'
                      : 'careerTopic.editLineHint',
                  )}
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={lines.length === 0 || isTooMany || isConfirming}
                onClick={() => onConfirm(proposal.proposalId, 'EDIT', { entry: lines.join('\n') })}
              >
                {isConfirming ? t('careerInterview.confirming') : t('careerInterview.saveEdited')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isConfirming}
                onClick={() => setIsEditing(false)}
              >
                {t('details.cancel')}
              </Button>
            </div>
          </div>
        ) : (
          <>
            {parts.length > 0 ? (
              <dl className="space-y-2">
                {parts.map(({ key, label }) => (
                  <div key={key} className="grid grid-cols-[140px_1fr] gap-2 text-sm">
                    <dt className="text-muted-foreground">{t(label)}</dt>
                    <dd className="min-w-0 break-words">
                      {!proposal.facts[key] || isDeclined(proposal.facts[key]) ? (
                        <span className="italic text-muted-foreground">
                          {t('careerTopic.noneGiven')}
                        </span>
                      ) : (
                        proposal.facts[key]
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <div className="space-y-1 text-sm">
              <p className="text-muted-foreground">{t('careerTopic.savedAs')}</p>
              <ul className="list-disc space-y-1 break-words pl-5">
                {proposed.map((line, index) => (
                  <li key={index}>{line}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={isConfirming}
                onClick={() => onConfirm(proposal.proposalId, 'ACCEPT')}
              >
                <Check className="mr-2 h-4 w-4" />
                {isConfirming ? t('careerInterview.confirming') : t('careerInterview.accept')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isConfirming}
                onClick={() => setIsEditing(true)}
              >
                <Pencil className="mr-2 h-4 w-4" />
                {t('careerInterview.edit')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isConfirming}
                onClick={() => onConfirm(proposal.proposalId, 'REJECT')}
              >
                <X className="mr-2 h-4 w-4" />
                {t('careerInterview.reject')}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
