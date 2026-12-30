import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus } from 'lucide-react';
import { Header } from '@/components/Header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CareerInterviewComposer } from '@/components/career-profile/CareerInterviewComposer';
import { CareerInterviewProgress } from '@/components/career-profile/CareerInterviewProgress';
import { CareerInterviewThread } from '@/components/career-profile/CareerInterviewThread';
import { CareerResumePreview } from '@/components/career-profile/CareerResumePreview';
import { useCurrentUserQuery } from '@/features/career-profile/queries';
import {
  CAREER_FACT_FIELDS,
  useCareerInterview,
} from '@/features/career-profile/useCareerInterview';
import { useReplyPlayback } from '@/features/career-profile/useReplyPlayback';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { groupCareerProfileItems } from '@/lib/career-profile';

export default function CareerInterview() {
  const { t } = useLanguage();
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [tab, setTab] = useState<'chat' | 'preview'>('chat');
  const { toast } = useToast();
  const { data: currentUser } = useCurrentUserQuery();
  const interview = useCareerInterview();
  const { playback, toggle: toggleListening, stop: stopListening } = useReplyPlayback(
    interview.sessionId,
    () => toast({ variant: 'destructive', title: t('careerInterview.listenError') }),
  );

  // What is known about the job being discussed. Once decided it is either
  // on the profile or gone, so it must not show a second time.
  const pendingFacts = interview.isTerminal
    ? null
    : interview.pendingProposal?.facts ?? interview.detail?.facts ?? null;
  const factCount = pendingFacts
    ? CAREER_FACT_FIELDS.filter((field) => pendingFacts[field]).length
    : null;

  // A dot on the Preview tab when it changed while the chat was in front.
  const previewSignature =
    interview.detail && interview.profile
      ? JSON.stringify([
          interview.profile.items.map((item) => [item.fieldKey, item.factValue]),
          pendingFacts,
        ])
      : null;
  const seenPreviewRef = useRef<string | null>(null);
  const [isPreviewUpdated, setIsPreviewUpdated] = useState(false);
  useEffect(() => {
    if (previewSignature === null) return;
    if (seenPreviewRef.current === null || tab === 'preview') {
      seenPreviewRef.current = previewSignature;
      setIsPreviewUpdated(false);
    } else if (seenPreviewRef.current !== previewSignature) {
      setIsPreviewUpdated(true);
    }
  }, [previewSignature, tab]);

  const confirmedCount = groupCareerProfileItems(interview.profile?.items ?? []).length;

  const actionErrorTitle =
    interview.actionError?.kind === 'conflict'
      ? t('careerInterview.versionConflictTitle')
      : interview.actionError?.kind === 'agent'
        ? t('careerInterview.agentUnavailableTitle')
        : interview.actionError?.kind === 'auth'
          ? t('careerInterview.sessionExpiredTitle')
          : interview.actionError?.kind === 'input'
            ? t('careerInterview.voiceInputErrorTitle')
            : interview.actionError?.kind === 'voice'
              ? t('careerInterview.voiceRepeatTitle')
              : t('careerInterview.sessionErrorTitle');
  const actionErrorDescription =
    interview.actionError?.kind === 'conflict'
      ? t('careerInterview.versionConflictDescription')
      : interview.actionError?.kind === 'agent'
        ? t('careerInterview.agentUnavailableDescription')
        : interview.actionError?.kind === 'auth'
          ? t('careerInterview.sessionExpiredDescription')
          : interview.actionError?.kind === 'input'
            ? t('careerInterview.voiceInputErrorDescription')
            : interview.actionError?.kind === 'voice'
              ? t('careerInterview.voiceRepeatDescription')
              : interview.actionError?.message || t('careerInterview.sessionErrorDescription');

  return (
    <div className="min-h-dvh bg-muted/40">
      <Header />
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:py-10">
        <div className="mb-4">
          <Button asChild variant="ghost" size="sm">
            <Link to="/career-profile">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t('careerInterview.backToProfile')}
            </Link>
          </Button>
        </div>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">{t('careerInterview.title')}</h1>
            <p className="text-sm text-muted-foreground">{t('careerInterview.description')}</p>
            {interview.detail ? (
              <CareerInterviewProgress
                confirmedCount={confirmedCount}
                factCount={factCount}
                status={interview.status}
              />
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {interview.sessionId && !interview.isTerminal ? (
              <AlertDialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" disabled={interview.isCancelling}>
                    {t('careerInterview.cancel')}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t('careerInterview.cancelTitle')}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('careerInterview.cancelDescription')}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('careerInterview.keepGoing')}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        interview.cancelSession();
                        setIsCancelDialogOpen(false);
                      }}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {t('careerInterview.cancelConfirm')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : null}
          </div>
        </div>

        {interview.actionError ? (
          <Alert
            variant={interview.actionError.kind === 'conflict' ? 'default' : 'destructive'}
            className="mb-6"
          >
            <AlertTitle>{actionErrorTitle}</AlertTitle>
            <AlertDescription className="space-y-2">
              <p>{actionErrorDescription}</p>
              {interview.actionError.kind === 'agent' && interview.actionError.canResend ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={interview.isSending || !interview.draft.trim()}
                  onClick={() => void interview.send(interview.draft)}
                >
                  {t('careerInterview.retry')}
                </Button>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}

        {interview.isStarting ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : interview.startError ? (
          <Card>
            <CardContent className="space-y-4 p-6 text-center">
              <p className="font-medium">{t('careerInterview.startErrorTitle')}</p>
              <p className="text-sm text-muted-foreground">
                {t('careerInterview.startErrorDescription')}
              </p>
              <Button onClick={() => interview.retryStart()}>{t('careerInterview.retry')}</Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div
              role="tablist"
              aria-label={t('careerInterview.title')}
              className="mb-4 inline-flex gap-1 rounded-lg border bg-card p-1 xl:hidden"
            >
              {(['chat', 'preview'] as const).map((value) => (
                <Button
                  key={value}
                  role="tab"
                  aria-selected={tab === value}
                  size="sm"
                  variant={tab === value ? 'default' : 'ghost'}
                  onClick={() => setTab(value)}
                >
                  {t(value === 'chat' ? 'careerInterview.tabChat' : 'careerInterview.tabPreview')}
                  {value === 'preview' && isPreviewUpdated ? (
                    <span
                      role="img"
                      aria-label={t('careerInterview.previewUpdated')}
                      className="ml-2 h-2 w-2 rounded-full bg-destructive"
                    />
                  ) : null}
                </Button>
              ))}
            </div>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_480px]">
              {/* Hidden, not removed: an open proposal edit must survive the switch. */}
              <div className={`min-w-0 ${tab === 'preview' ? 'hidden xl:block' : ''}`}>
                <Card>
                  <CardContent className="space-y-6 p-4 sm:p-6">
                    {interview.isSessionLoading && interview.messages.length === 0 ? (
                      <div className="flex items-center justify-center py-16">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : (
                      <CareerInterviewThread
                        messages={interview.messages}
                        sendingText={interview.sendingText}
                        pendingProposal={interview.pendingProposal}
                        isConfirming={interview.isConfirming}
                        onConfirm={interview.confirmProposal}
                        playback={playback}
                        onListen={(id, text) => void toggleListening(id, text)}
                      >
                        {interview.isTerminal ? (
                          <Alert>
                            <AlertTitle>
                              {interview.status === 'COMPLETED'
                                ? t('careerInterview.completedNotice')
                                : t('careerInterview.cancelledNotice')}
                            </AlertTitle>
                            <AlertDescription className="mt-3 flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                disabled={interview.isStartingNext}
                                onClick={interview.startNext}
                              >
                                <Plus className="mr-2 h-4 w-4" />
                                {interview.status === 'COMPLETED'
                                  ? t('careerProfile.addExperience')
                                  : t('careerInterview.startNew')}
                              </Button>
                              <Button asChild size="sm" variant="outline">
                                <Link to="/career-profile">{t('careerInterview.viewProfile')}</Link>
                              </Button>
                            </AlertDescription>
                          </Alert>
                        ) : null}
                      </CareerInterviewThread>
                    )}
                    <CareerInterviewComposer
                      value={interview.draft}
                      onChange={interview.setDraft}
                      onSend={(text) => void interview.send(text)}
                      disabled={
                        !interview.detail ||
                        interview.isTerminal ||
                        interview.pendingProposal !== null
                      }
                      isSending={interview.isSending}
                      isRecording={interview.isRecording}
                      recordingSeconds={interview.recordingSeconds}
                      isLiveTranscribing={interview.isLiveTranscribing}
                      isTranscribing={interview.isTranscribing}
                      voiceStatus={interview.voiceStatus}
                      onToggleRecording={() => {
                        // The microphone must not pick up the spoken reply.
                        stopListening();
                        interview.toggleRecording();
                      }}
                    />
                  </CardContent>
                </Card>
              </div>

              <aside
                className={`min-w-0 space-y-3 xl:sticky xl:top-28 xl:max-h-[calc(100vh-8rem)] xl:self-start xl:overflow-y-auto xl:pr-1 ${
                  tab === 'chat' ? 'hidden xl:block' : ''
                }`}
              >
                <CareerResumePreview
                  name={currentUser?.fullName?.trim() || null}
                  items={interview.profile?.items ?? []}
                  pendingFacts={pendingFacts}
                />
                <p className="text-xs text-muted-foreground">
                  {t('careerInterview.previewNote')}{' '}
                  <Link
                    to="/career-profile"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t('careerInterview.previewEdit')}
                  </Link>
                </p>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
