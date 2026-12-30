import { useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/contexts/LanguageContext';
import { useUpdateCareerSummaryMutation } from '@/features/career-profile/queries';
import { useToast } from '@/hooks/use-toast';

/** The server refuses longer summaries. */
const MAX_SUMMARY_LENGTH = 2000;

/** The person's own words about themselves. Saving is their confirmation. */
export function CareerSummaryCard({ summary }: { summary: string | null }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  const { mutate, isPending } = useUpdateCareerSummaryMutation();

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (draft === null || isPending) return;
    const next = draft.trim() || null;
    if (next === (summary || null)) {
      setDraft(null);
      return;
    }
    mutate(next, {
      onSuccess: () => setDraft(null),
      // The field stays open with the text, so it can be tried again.
      onError: () =>
        toast({
          variant: 'destructive',
          title: t('careerProfile.editErrorTitle'),
          description: t('careerProfile.editErrorDescription'),
        }),
    });
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold leading-tight">{t('careerProfile.summary')}</h2>
          {draft === null ? (
            <Button size="sm" variant="outline" onClick={() => setDraft(summary ?? '')}>
              <Pencil className="mr-2 h-4 w-4" />
              {t(summary ? 'careerProfile.summaryEdit' : 'careerProfile.summaryAdd')}
            </Button>
          ) : null}
        </div>
        {draft === null ? (
          <p
            className={
              summary ? 'whitespace-pre-line break-words text-sm' : 'text-sm text-muted-foreground'
            }
          >
            {summary || t('careerProfile.summaryEmpty')}
          </p>
        ) : (
          <form onSubmit={save} className="space-y-3">
            <Textarea
              autoFocus
              rows={6}
              value={draft}
              maxLength={MAX_SUMMARY_LENGTH}
              disabled={isPending}
              onChange={(event) => setDraft(event.target.value)}
              aria-label={t('careerProfile.summary')}
            />
            <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
              <span>{summary ? t('careerProfile.summaryHint') : null}</span>
              <span>
                {t('careerProfile.summaryCount', { count: draft.length, max: MAX_SUMMARY_LENGTH })}
              </span>
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={isPending || (!summary && !draft.trim())}>
                {isPending ? t('careerProfile.saving') : t('careerProfile.saveEntry')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => setDraft(null)}
              >
                {t('details.cancel')}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
