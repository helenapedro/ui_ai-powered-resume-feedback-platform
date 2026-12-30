import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { CareerPreviewNote } from '@/components/career-profile/CareerPreviewNote';
import { CareerResumePreview } from '@/components/career-profile/CareerResumePreview';
import { QuickBuildReview } from '@/components/career-profile/QuickBuildReview';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCareerProfileQuery, useCurrentUserQuery } from '@/features/career-profile/queries';
import { MAX_QUICK_BUILD_TEXT, useQuickBuild } from '@/features/career-profile/useQuickBuild';

export function QuickBuild({ onGoGuided }: { onGoGuided: () => void }) {
  const { language, setLanguage, t } = useLanguage();
  const quick = useQuickBuild();
  const { data: profile } = useCareerProfileQuery();
  const { data: currentUser } = useCurrentUserQuery();
  const [isLanguageKept, setIsLanguageKept] = useState(false);
  // Lives and dies with this page, so it never reaches another account.
  const [clearedText, setClearedText] = useState('');
  const { stage, batch, result } = quick;
  const canUndoClear = !quick.text && clearedText !== '';
  const reviewCount = batch
    ? batch.experiences.length +
      Object.values(batch.sections)
        .flat()
        .filter((entry) => entry.trim()).length
    : 0;
  const pending =
    stage === 'review' && batch ? { jobs: batch.experiences, sections: batch.sections } : null;
  const isTooLong = quick.text.length > MAX_QUICK_BUILD_TEXT;
  const textLanguage = batch?.language ?? null;
  const offerLanguage =
    stage === 'review' && textLanguage !== null && textLanguage !== language && !isLanguageKept;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_480px]">
      <Card className="min-w-0 self-start">
        <CardContent className="space-y-4 p-4 sm:p-6">
          {quick.error ? (
            <Alert variant="destructive">
              <AlertDescription>{t(quick.error)}</AlertDescription>
            </Alert>
          ) : null}

          {stage === 'paste' ? (
            <>
              <div className="space-y-1">
                <h2 className="text-lg font-semibold">{t('quickBuild.pasteTitle')}</h2>
                <p className="text-sm text-muted-foreground">{t('quickBuild.pasteDescription')}</p>
              </div>
              <Textarea
                rows={14}
                value={quick.text}
                disabled={quick.busy !== null}
                onChange={(event) => quick.setText(event.target.value)}
                aria-label={t('quickBuild.pasteLabel')}
                placeholder={t('quickBuild.pasteLabel')}
              />
              <p
                className={`text-right text-xs ${isTooLong ? 'text-destructive' : 'text-muted-foreground'}`}
              >
                {isTooLong ? `${t('quickBuild.tooLong')} ` : ''}
                {quick.text.length} / {MAX_QUICK_BUILD_TEXT}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  disabled={quick.busy !== null || !quick.text.trim() || isTooLong}
                  onClick={() => void quick.build()}
                >
                  {quick.busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {quick.busy ? t('quickBuild.reading') : t('quickBuild.read')}
                </Button>
                {/* One button, so that keyboard focus stays on it. */}
                <Button
                  variant="outline"
                  disabled={quick.busy !== null || (!quick.text && !canUndoClear)}
                  onClick={() => {
                    setClearedText(quick.text);
                    quick.setText(canUndoClear ? clearedText : '');
                  }}
                >
                  {t(canUndoClear ? 'quickBuild.undoClear' : 'quickBuild.clear')}
                </Button>
                {quick.isWaiting ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    {t('quickBuild.stillReading')}
                  </p>
                ) : null}
              </div>
            </>
          ) : null}

          {stage === 'review' && batch ? (
            <>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{t('quickBuild.reviewTitle')}</h2>
                  <Badge variant="secondary">
                    {t('quickBuild.reviewCount', { count: reviewCount })}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{t('quickBuild.reviewDescription')}</p>
              </div>
              {offerLanguage && textLanguage ? (
                <Alert>
                  <AlertDescription className="flex flex-wrap items-center gap-2">
                    <span className="mr-auto">
                      {t(
                        textLanguage === 'pt'
                          ? 'quickBuild.textIsPortuguese'
                          : 'quickBuild.textIsEnglish',
                      )}
                    </span>
                    <Button size="sm" onClick={() => setLanguage(textLanguage)}>
                      {t('quickBuild.switchLanguage')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setIsLanguageKept(true)}>
                      {t('quickBuild.keepLanguage')}
                    </Button>
                  </AlertDescription>
                </Alert>
              ) : null}
              <QuickBuildReview
                batch={batch}
                onChange={quick.setBatch}
                disabled={quick.busy !== null}
                experienceError={quick.experienceError}
                sectionError={quick.sectionError}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={quick.busy !== null || !quick.canConfirm}
                  onClick={() => void quick.confirm()}
                >
                  {quick.busy ? t('careerProfile.saving') : t('quickBuild.confirm')}
                </Button>
                <Button variant="outline" disabled={quick.busy !== null} onClick={quick.editText}>
                  {t('quickBuild.editText')}
                </Button>
              </div>
            </>
          ) : null}

          {stage === 'empty' ? (
            <>
              <h2 className="text-lg font-semibold">{t('quickBuild.emptyTitle')}</h2>
              <p className="text-sm text-muted-foreground">{t('quickBuild.emptyDescription')}</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={onGoGuided}>{t('careerProfile.startInterview')}</Button>
                <Button variant="outline" onClick={quick.editText}>
                  {t('quickBuild.editText')}
                </Button>
                <Button asChild variant="outline">
                  <Link to="/career-profile">{t('quickBuild.addByHand')}</Link>
                </Button>
              </div>
            </>
          ) : null}

          {result ? (
            <>
              <h2 className="text-lg font-semibold">{t('quickBuild.doneTitle')}</h2>
              <p className="text-sm text-muted-foreground" role="status">
                {result.already
                  ? t('quickBuild.doneAlready')
                  : t('quickBuild.doneSaved', { count: result.saved })}
                {result.skipped > 0
                  ? ` ${t('quickBuild.doneSkipped', { count: result.skipped })}`
                  : ''}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button asChild>
                  <Link to="/career-profile">{t('careerInterview.viewProfile')}</Link>
                </Button>
                <Button variant="outline" onClick={quick.startAgain}>
                  {t('quickBuild.pasteMore')}
                </Button>
              </div>
            </>
          ) : null}
        </CardContent>
      </Card>

      {/* Below the form an empty sheet is only something to scroll past. */}
      <aside
        className={`min-w-0 space-y-3 self-start xl:sticky xl:top-28 xl:max-h-[calc(100vh-8rem)] xl:overflow-y-auto xl:pr-1 ${
          profile?.items.length || pending ? '' : 'hidden xl:block'
        }`}
      >
        <CareerResumePreview
          name={currentUser?.fullName?.trim() || null}
          summary={profile?.summary ?? null}
          items={profile?.items ?? []}
          pending={pending}
        />
        <CareerPreviewNote
          note={t(pending ? 'quickBuild.previewPendingNote' : 'quickBuild.previewNote')}
          canCreateResume={Boolean(profile?.items.length)}
        />
      </aside>
    </div>
  );
}
