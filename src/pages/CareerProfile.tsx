import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, FileText, Loader2, Plus, Upload } from 'lucide-react';
import { Header } from '@/components/Header';
import { CareerExperienceCard } from '@/components/career-profile/CareerExperienceCard';
import { CareerNav } from '@/components/career-profile/CareerNav';
import { CareerSectionCard } from '@/components/career-profile/CareerSectionCard';
import {
  CareerSectionFilter,
  type CareerFilter,
} from '@/components/career-profile/CareerSectionFilter';
import { CareerSummaryCard } from '@/components/career-profile/CareerSummaryCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCareerProfileQuery, useCurrentUserQuery } from '@/features/career-profile/queries';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import type { CareerSectionKind } from '@/types';
import {
  CAREER_SECTION_KINDS,
  careerSectionEntries,
  groupCareerProfileItems,
} from '@/lib/career-profile';
import { errorText } from '@/lib/server-errors';
import { cn } from '@/lib/utils';

export default function CareerProfile() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { data, isLoading, error, refetch } = useCareerProfileQuery();
  const { data: currentUser } = useCurrentUserQuery();
  const [chosenFilter, setChosenFilter] = useState<CareerFilter>('all');

  useEffect(() => {
    if (error) {
      toast({
        variant: 'destructive',
        title: t('careerProfile.loadErrorTitle'),
        description: errorText(error, t, 'careerProfile.loadErrorDescription'),
      });
    }
  }, [error, t, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/40">
        <Header />
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  const experiences = groupCareerProfileItems(data?.items ?? []);
  const sectionEntries = careerSectionEntries(data?.items ?? []);
  const total = experiences.length + sectionEntries.length;
  const countOf = (kind: CareerSectionKind) =>
    sectionEntries.filter((item) => item.kind === kind).length;
  // With nothing left the filter goes away, so nothing may stay hidden.
  const filter = total > 0 ? chosenFilter : 'all';
  // Hidden, not removed: text typed into a section must survive the switch.
  const hiddenUnless = (kind: CareerFilter) =>
    filter === 'all' || filter === kind ? undefined : 'hidden';
  // The account holder's name comes from the account, never from the
  // interview. When fullName is missing or blank, show nothing for the
  // name rather than inventing one.
  const displayName = currentUser?.fullName?.trim() || null;

  return (
    <div className="min-h-screen bg-muted/40">
      <Header />
      <main className="container max-w-3xl py-10 px-4">
        <CareerNav />
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            {/* The tab above already names the page, so without a name the title is for screen readers only. */}
            <h1 className={displayName ? 'text-2xl font-bold' : 'sr-only'}>
              {displayName ?? t('careerProfile.title')}
            </h1>
            <p className="text-sm text-muted-foreground">{t('careerProfile.description')}</p>
          </div>
          {data?.items.length ? (
            <Button asChild>
              <Link to="/career-profile/resumes">
                <FileText className="mr-2 h-4 w-4" />
                {t('careerResumes.title')}
              </Link>
            </Button>
          ) : null}
        </div>

        {/* A failed refresh keeps the page, and with it any unsaved text. */}
        {!data ? (
          <Card>
            <CardContent className="space-y-4 p-6 text-center">
              <p className="font-medium">{t('careerProfile.loadErrorTitle')}</p>
              <p className="text-sm text-muted-foreground">{t('careerProfile.loadErrorDescription')}</p>
              <Button onClick={() => void refetch()}>{t('feedback.tryAgain')}</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <CareerSummaryCard summary={data.summary} />
            {total > 0 ? (
              <CareerSectionFilter
                value={filter}
                counts={{
                  all: total,
                  experience: experiences.length,
                  education: countOf('education'),
                  training: countOf('training'),
                  languages: countOf('languages'),
                  skills: countOf('skills'),
                }}
                onChange={setChosenFilter}
              />
            ) : null}
            {experiences.length === 0 ? (
              <Card className={hiddenUnless('experience')}>
                <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
                  <Briefcase className="h-8 w-8 text-muted-foreground" />
                  <p className="font-medium">{t('careerProfile.emptyTitle')}</p>
                  <p className="text-sm text-muted-foreground">{t('careerProfile.emptyDescription')}</p>
                  <p className="text-sm text-muted-foreground">{t('careerProfile.experienceOptional')}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                    <Button asChild variant="outline">
                      <Link to="/upload">
                        <Upload className="mr-2 h-4 w-4" />
                        {t('careerProfile.uploadCv')}
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link to="/career-profile/interview">{t('careerProfile.pasteText')}</Link>
                    </Button>
                    <Button asChild>
                      <Link to="/career-profile/interview?mode=guided">{t('careerProfile.startInterview')}</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className={cn('space-y-6', hiddenUnless('experience'))}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">{t('careerProfile.workExperience')}</h2>
                    <Badge variant="secondary">{experiences.length}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link to="/career-profile/interview">{t('careerProfile.pasteText')}</Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/career-profile/interview?mode=guided">
                        <Plus className="mr-2 h-4 w-4" />
                        {t('careerProfile.addExperience')}
                      </Link>
                    </Button>
                  </div>
                </div>
                {experiences.map((experience) => (
                  <CareerExperienceCard key={experience.originProposalId} experience={experience} />
                ))}
              </div>
            )}
            {CAREER_SECTION_KINDS.map((kind) => (
              <div key={kind} className={hiddenUnless(kind)}>
                <CareerSectionCard
                  kind={kind}
                  entries={sectionEntries.filter((item) => item.kind === kind)}
                />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
