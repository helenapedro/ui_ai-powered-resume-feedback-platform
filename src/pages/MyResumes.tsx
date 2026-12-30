import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Header } from '@/components/Header';
import { ResumeCard, ResumeCardSkeleton } from '@/components/ResumeCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/useAuth';
import { getPinnedResumeIds, togglePinnedResumeId } from '@/lib/pinned-resumes';
import { useResumesQuery } from '@/features/resumes/queries';
import { useImportResumeToCareerProfileMutation } from '@/features/career-profile/queries';
import { ApiError } from '@/services/api-errors';
import type { ResumeSummary } from '@/types';
import { Briefcase, Calendar, FileText, Pin, Plus, Search, Upload } from 'lucide-react';
import { formatTimeAgo } from '@/lib/dates';
import { useLanguage } from '@/contexts/LanguageContext';

export default function MyResumes() {
  const [pinnedResumeIds, setPinnedResumeIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [importingResumeId, setImportingResumeId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const { data: resumes = [], isLoading, error } = useResumesQuery();
  const importResumeMutation = useImportResumeToCareerProfileMutation();

  useEffect(() => {
    if (error) {
      toast({
        variant: 'destructive',
        title: t('resumes.loadErrorTitle'),
        description: error instanceof Error ? error.message : t('resumes.loadErrorDescription'),
      });
    }
  }, [error, t, toast]);

  useEffect(() => {
    if (!user?.id) {
      setPinnedResumeIds([]);
      return;
    }

    setPinnedResumeIds(getPinnedResumeIds(user.id));
  }, [user?.id]);

  const filteredResumes = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const visibleResumes = normalizedQuery
      ? resumes.filter((resume) => (resume.title || '').toLowerCase().includes(normalizedQuery))
      : resumes;

    return [...visibleResumes].sort((left, right) => {
      const leftPinned = pinnedResumeIds.includes(left.id);
      const rightPinned = pinnedResumeIds.includes(right.id);

      if (leftPinned !== rightPinned) {
        return leftPinned ? -1 : 1;
      }

      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
    });
  }, [pinnedResumeIds, resumes, searchQuery]);

  const handleTogglePin = (resumeId: string) => {
    if (!user?.id) {
      return;
    }

    setPinnedResumeIds(togglePinnedResumeId(user.id, resumeId));
  };

  const handleBuildCareerProfile = (resumeId: string) => {
    setImportingResumeId(resumeId);
    importResumeMutation.mutate(
      { resumeId },
      {
        onSuccess: (result) => {
          setImportingResumeId(null);
          if (result.proposalId && result.sessionId) {
            navigate(`/career-profile/interview?sessionId=${result.sessionId}`);
          } else if (result.proposalId) {
            navigate('/career-profile/interview?mode=guided');
          } else {
            navigate('/career-profile');
          }
        },
        onError: (mutationError) => {
          setImportingResumeId(null);
          const status = mutationError instanceof ApiError ? mutationError.status : null;
          if (status === 409) {
            toast({
              variant: 'destructive',
              title: t('careerProfile.importConflictTitle'),
              description: t('careerProfile.importConflictDescription'),
            });
          } else if (status === 422) {
            toast({
              variant: 'destructive',
              title: t('careerProfile.importUnreadableTitle'),
              description:
                mutationError instanceof Error && mutationError.message
                  ? mutationError.message
                  : t('careerProfile.importUnreadableDescription'),
            });
          } else if (status === 502 || status === 503) {
            toast({
              variant: 'destructive',
              title: t('careerInterview.agentUnavailableTitle'),
              description: t('careerInterview.agentUnavailableDescription'),
            });
          } else {
            toast({
              variant: 'destructive',
              title: t('careerProfile.importErrorTitle'),
              description: t('careerProfile.importErrorDescription'),
            });
          }
        },
      },
    );
  };

  const pinnedResumes = filteredResumes.filter((resume) => pinnedResumeIds.includes(resume.id));
  const unpinnedResumes = filteredResumes.filter((resume) => !pinnedResumeIds.includes(resume.id));
  const activeResumeCount = resumes.filter((resume) => resume.currentVersionId).length;
  const latestResume = useMemo(
    () =>
      resumes.length > 0
        ? [...resumes].sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())[0]
        : null,
    [resumes]
  );
  const isSearching = searchQuery.trim().length > 0;
  const mainSectionResumes = isSearching ? filteredResumes : unpinnedResumes;

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1">
        <section className="border-b bg-background">
          <div className="container max-w-[1440px] px-4 py-8">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <Badge variant="outline" className="mb-3 gap-2">
                  <FileText className="h-3.5 w-3.5" />
                  {t('resumes.workflowBadge')}
                </Badge>
                <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{t('resumes.title')}</h1>
                <p className="mt-2 text-muted-foreground">
                  {t('resumes.description')}
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative min-w-full sm:min-w-[320px]">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={t('resumes.searchPlaceholder')}
                    className="pl-9"
                  />
                </div>
                <Button asChild>
                  <Link to="/upload">
                    <Plus className="mr-2 h-4 w-4" />
                    {t('resumes.newResume')}
                  </Link>
                </Button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">
              <DashboardStat label={t('resumes.totalWorkflows')} value={resumes.length.toString()} icon={FileText} />
              <DashboardStat label={t('resumes.activeWorkflows')} value={activeResumeCount.toString()} icon={Upload} />
              <DashboardStat
                label={t('resumes.newestWorkflow')}
                value={latestResume ? formatTimeAgo(latestResume.createdAt, language) : t('resumes.noneYet')}
                icon={Calendar}
              />
            </div>
          </div>
        </section>

        <section className="container max-w-[1440px] px-4 py-8">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[...Array(8)].map((_, index) => (
                <ResumeCardSkeleton key={index} />
              ))}
            </div>
          ) : resumes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={t('resumes.emptyTitle')}
              description={t('resumes.emptyDescription')}
              actionLabel={t('resumes.emptyAction')}
              actionHref="/upload"
              secondaryActionLabel={t('resumes.emptySecondaryAction')}
              secondaryActionHref="/career-profile/interview?mode=guided"
            />
          ) : filteredResumes.length === 0 ? (
            <EmptyState
              icon={Search}
              title={t('resumes.noResultsTitle')}
              description={t('resumes.noResultsDescription')}
            />
          ) : (
            <div className="space-y-10">
              {pinnedResumes.length > 0 && !isSearching && (
                <WorkflowSection
                  title={t('resumes.pinned')}
                  description={t('resumes.pinnedDescription')}
                  icon={Pin}
                >
                  <ResumeGrid
                    resumes={pinnedResumes}
                    pinnedResumeIds={pinnedResumeIds}
                    onTogglePin={handleTogglePin}
                    onBuildCareerProfile={handleBuildCareerProfile}
                    importingResumeId={importingResumeId}
                  />
                </WorkflowSection>
              )}

              {mainSectionResumes.length > 0 && (
                <WorkflowSection
                  title={isSearching ? t('resumes.searchResults') : pinnedResumes.length > 0 ? t('resumes.allWorkflows') : t('resumes.recentWorkflows')}
                  description={
                    isSearching
                      ? filteredResumes.length === 1
                        ? t('resumes.matchingOne')
                        : t('resumes.matchingMany', { count: filteredResumes.length })
                      : t('resumes.sortedDescription')
                  }
                  icon={FileText}
                >
                  <ResumeGrid
                    resumes={mainSectionResumes}
                    pinnedResumeIds={pinnedResumeIds}
                    onTogglePin={handleTogglePin}
                    onBuildCareerProfile={handleBuildCareerProfile}
                    importingResumeId={importingResumeId}
                  />
                </WorkflowSection>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

interface DashboardStatProps {
  label: string;
  value: string;
  icon: typeof FileText;
}

function DashboardStat({ label, value, icon: Icon }: DashboardStatProps) {
  return (
    <Card className="border-border/80 shadow-sm">
      <CardContent className="flex items-center gap-3 p-4">
        <div className="rounded-md bg-primary/10 p-2">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
          <p className="mt-1 truncate text-lg font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

interface WorkflowSectionProps {
  title: string;
  description: string;
  icon: typeof FileText;
  children: ReactNode;
}

function WorkflowSection({ title, description, icon: Icon, children }: WorkflowSectionProps) {
  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Icon className="h-5 w-5 text-primary" />
            {title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

interface ResumeGridProps {
  resumes: ResumeSummary[];
  pinnedResumeIds: string[];
  onTogglePin: (resumeId: string) => void;
  onBuildCareerProfile: (resumeId: string) => void;
  importingResumeId: string | null;
}

function ResumeGrid({ resumes, pinnedResumeIds, onTogglePin, onBuildCareerProfile, importingResumeId }: ResumeGridProps) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {resumes.map((resume) => (
        <ResumeCard
          key={resume.id}
          resume={resume}
          showActions
          isPinned={pinnedResumeIds.includes(resume.id)}
          onTogglePin={onTogglePin}
          onBuildCareerProfile={onBuildCareerProfile}
          isBuildingCareerProfile={importingResumeId === resume.id}
        />
      ))}
    </div>
  );
}

interface EmptyStateProps {
  icon: typeof FileText;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  secondaryActionLabel?: string;
  secondaryActionHref?: string;
}

function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  secondaryActionLabel,
  secondaryActionHref,
}: EmptyStateProps) {
  return (
    <div className="rounded-lg border bg-background py-20 text-center shadow-sm">
      <Icon className="mx-auto mb-4 h-14 w-14 text-muted-foreground" />
      <h2 className="mb-2 text-xl font-semibold">{title}</h2>
      <p className="mx-auto mb-6 max-w-md text-muted-foreground">{description}</p>
      {((actionLabel && actionHref) || (secondaryActionLabel && secondaryActionHref)) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actionLabel && actionHref && (
            <Button asChild>
              <Link to={actionHref}>
                <Plus className="mr-2 h-4 w-4" />
                {actionLabel}
              </Link>
            </Button>
          )}
          {secondaryActionLabel && secondaryActionHref && (
            <Button asChild variant="outline">
              <Link to={secondaryActionHref}>
                <Briefcase className="mr-2 h-4 w-4" />
                {secondaryActionLabel}
              </Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
