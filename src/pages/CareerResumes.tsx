import { useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';
import { Download, Eye, FileText, Loader2 } from 'lucide-react';
import { CareerNav } from '@/components/career-profile/CareerNav';
import { CareerResumePreview } from '@/components/career-profile/CareerResumePreview';
import { Header } from '@/components/Header';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCareerProfileQuery, useCurrentUserQuery } from '@/features/career-profile/queries';
import { useResumeGeneration } from '@/features/career-profile/useResumeGeneration';
import { useToast } from '@/hooks/use-toast';
import {
  CAREER_SECTION_KINDS,
  CAREER_SECTION_TITLES,
  careerSectionEntries,
  groupCareerProfileItems,
} from '@/lib/career-profile';
import { resumeService } from '@/services/resumes';
import { sessionService } from '@/services/session';
import type { CareerProfileResponse } from '@/types';

/** Turns the confirmed career profile into a PDF resume. */
export default function CareerResumes() {
  const { t } = useLanguage();
  const { data: profile, isLoading, refetch } = useCareerProfileQuery();

  return (
    <div className="min-h-dvh bg-muted/40">
      <Header />
      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:py-10">
        <CareerNav />
        <div className="mb-6 space-y-2">
          <h1 className="text-2xl font-bold">{t('careerResumes.title')}</h1>
          <p className="text-sm text-muted-foreground">{t('careerResumes.description')}</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !profile ? (
          <Card>
            <CardContent className="space-y-4 p-6 text-center">
              <p className="font-medium">{t('careerProfile.loadErrorTitle')}</p>
              <Button onClick={() => void refetch()}>{t('feedback.tryAgain')}</Button>
            </CardContent>
          </Card>
        ) : profile.items.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
              <FileText className="h-8 w-8 text-muted-foreground" />
              <h2 className="font-medium">{t('careerResumes.emptyTitle')}</h2>
              <p className="text-sm text-muted-foreground">{t('careerResumes.emptyDescription')}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Button asChild>
                  <Link to="/career-profile/interview">{t('careerProfile.pasteText')}</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/career-profile/interview?mode=guided">
                    {t('careerProfile.startInterview')}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <CreateResume profile={profile} />
        )}
      </main>
    </div>
  );
}

function CreateResume({ profile }: { profile: CareerProfileResponse }) {
  const { language, t } = useLanguage();
  const { toast } = useToast();
  const { data: currentUser } = useCurrentUserQuery();
  const [isDownloading, setIsDownloading] = useState(false);
  const generation = useResumeGeneration(profile);
  const { done } = generation;
  const name = currentUser?.fullName?.trim() || null;
  const hasExperience = groupCareerProfileItems(profile.items).length > 0;
  const filled = new Set(careerSectionEntries(profile.items).map((entry) => entry.kind));
  const omitted = [
    ...(hasExperience ? [] : [t('careerProfile.workExperience')]),
    ...CAREER_SECTION_KINDS.filter((kind) => !filled.has(kind)).map((kind) =>
      t(CAREER_SECTION_TITLES[kind]),
    ),
  ];

  const download = async () => {
    const token = sessionService.getToken();
    if (!done || !token || isDownloading) return;
    setIsDownloading(true);
    try {
      await resumeService.downloadVersion(done.resumeId, done.versionId, token);
    } catch {
      toast({ variant: 'destructive', title: t('careerResumes.downloadError') });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <Card className="min-w-0 self-start lg:sticky lg:top-28">
        <CardContent className="space-y-4 p-4 sm:p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">{t('careerResumes.createTitle')}</h2>
            <p className="text-sm text-muted-foreground">{t('careerResumes.createDescription')}</p>
          </div>

          {omitted.length > 0 ? (
            <div className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
              <p>{t('careerResumes.omitted', { sections: omitted.join(', ') })}</p>
              {hasExperience ? null : <p>{t('careerResumes.experienceOptional')}</p>}
            </div>
          ) : null}

          {currentUser && !name ? (
            <Alert>
              <AlertDescription>
                {t('careerResumes.nameMissing')}{' '}
                <Link
                  to="/profile"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {t('careerResumes.addName')}
                </Link>
              </AlertDescription>
            </Alert>
          ) : null}

          {generation.error || generation.hasFailed ? (
            <Alert variant="destructive">
              <AlertDescription>
                {t(generation.error ?? 'careerResumes.failed')}
              </AlertDescription>
            </Alert>
          ) : null}

          {done && !generation.isBusy ? (
            <Alert>
              <AlertTitle>
                {t(generation.isOutdated ? 'careerResumes.outdatedTitle' : 'careerResumes.doneTitle')}
              </AlertTitle>
              <AlertDescription className="space-y-3">
                <p>
                  {generation.isOutdated
                    ? t('careerResumes.outdatedDescription')
                    : t('careerResumes.doneDescription')}
                </p>
                {done.finishedAt ? (
                  <p className="text-xs text-muted-foreground">
                    {t('careerResumes.createdOn', {
                      date: format(new Date(done.finishedAt), 'd MMM yyyy, HH:mm', {
                        locale: language === 'pt' ? pt : undefined,
                      }),
                    })}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link to={`/resume/${done.resumeId}?versionId=${done.versionId}`}>
                      <Eye className="mr-2 h-4 w-4" />
                      {t('careerResumes.open')}
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isDownloading}
                    onClick={() => void download()}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {t('careerResumes.download')}
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ) : null}

          {generation.isUnreachable ? (
            <Alert>
              <AlertDescription className="space-y-3">
                <p>{t('careerResumes.unreachable')}</p>
                <Button size="sm" variant="outline" onClick={generation.checkAgain}>
                  {t('careerResumes.checkAgain')}
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <Button
              className="w-full"
              variant={done && !generation.isOutdated && !generation.isBusy ? 'outline' : 'default'}
              disabled={generation.isBusy || generation.isChecking}
              onClick={generation.create}
            >
              {generation.isBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {generation.isBusy
                ? t('careerResumes.creating')
                : t(done ? 'careerResumes.createAgain' : 'careerResumes.create')}
            </Button>
          )}
          {generation.isBusy ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t('careerResumes.creatingHint')}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="min-w-0 space-y-3">
        <CareerResumePreview
          name={name}
          summary={profile.summary}
          items={profile.items}
          pending={null}
        />
        <p className="text-xs text-muted-foreground">
          {t('careerResumes.previewNote')}{' '}
          <Link
            to="/career-profile"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {t('careerInterview.previewEdit')}
          </Link>
        </p>
      </div>
    </div>
  );
}
