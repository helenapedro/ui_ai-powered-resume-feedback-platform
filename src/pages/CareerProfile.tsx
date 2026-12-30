import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, FileText, Loader2, Plus, Upload } from 'lucide-react';
import { Header } from '@/components/Header';
import { CareerExperienceCard } from '@/components/career-profile/CareerExperienceCard';
import { CareerSectionCard } from '@/components/career-profile/CareerSectionCard';
import { CareerSummaryCard } from '@/components/career-profile/CareerSummaryCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCareerProfileQuery, useCurrentUserQuery } from '@/features/career-profile/queries';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  CAREER_SECTION_KINDS,
  careerSectionEntries,
  groupCareerProfileItems,
} from '@/lib/career-profile';

export default function CareerProfile() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { data, isLoading, error, refetch } = useCareerProfileQuery();
  const { data: currentUser } = useCurrentUserQuery();

  useEffect(() => {
    if (error) {
      toast({
        variant: 'destructive',
        title: t('careerProfile.loadErrorTitle'),
        description: error instanceof Error ? error.message : t('careerProfile.loadErrorDescription'),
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
  // The account holder's name comes from the account, never from the
  // interview. When fullName is missing or blank, show nothing for the
  // name rather than inventing one.
  const displayName = currentUser?.fullName?.trim() || null;

  return (
    <div className="min-h-screen bg-muted/40">
      <Header />
      <main className="container max-w-3xl py-10 px-4">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">{t('careerProfile.title')}</h1>
            {displayName ? <p className="text-lg font-medium">{displayName}</p> : null}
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
            {experiences.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center gap-2 p-6 text-center">
                  <Briefcase className="h-8 w-8 text-muted-foreground" />
                  <p className="font-medium">{t('careerProfile.emptyTitle')}</p>
                  <p className="text-sm text-muted-foreground">{t('careerProfile.emptyDescription')}</p>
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
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">{t('careerProfile.workExperience')}</h2>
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
              </>
            )}
            {CAREER_SECTION_KINDS.map((kind) => (
              <CareerSectionCard
                key={kind}
                kind={kind}
                entries={sectionEntries.filter((item) => item.kind === kind)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
