import { Card } from '@/components/ui/card';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  CAREER_SECTION_KINDS,
  CAREER_SECTION_TITLES,
  careerSectionEntries,
  groupCareerProfileItems,
  responsibilityLines,
} from '@/lib/career-profile';
import type { CareerProfileItemResponse, CareerSectionKind } from '@/types';

type PreviewJob = {
  employer?: string;
  jobTitle?: string;
  startDate?: string;
  endDate?: string;
  responsibilities?: string;
};

function Job({ job }: { job: PreviewJob }) {
  const bullets = responsibilityLines(job.responsibilities);
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="min-w-0 break-words text-sm font-semibold">
          {[job.jobTitle, job.employer].filter(Boolean).join(', ')}
        </p>
        <p className="text-xs text-muted-foreground">
          {[job.startDate, job.endDate].filter(Boolean).join(' - ')}
        </p>
      </div>
      {bullets.length > 0 ? (
        <ul className="mt-1 list-disc space-y-1 break-words pl-5 text-sm">
          {bullets.map((bullet, index) => (
            <li key={index}>{bullet}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

const headingClass =
  'mt-6 border-b border-primary/60 pb-1 text-xs font-bold uppercase tracking-wider text-primary';

/** What was found but is not confirmed yet. Jobs are facts by field key. */
export interface PendingCareerFacts {
  jobs: Partial<Record<string, string | null>>[];
  sections?: Partial<Record<CareerSectionKind, string[]>>;
}

const pendingClass = 'mt-3 rounded-md border-2 border-dashed border-primary/40 bg-muted/50 p-3';

interface CareerResumePreviewProps {
  name: string | null;
  summary: string | null;
  items: CareerProfileItemResponse[];
  pending: PendingCareerFacts | null;
}

/**
 * The confirmed profile laid out as a resume, plus what is still being
 * reviewed, dashed until it is confirmed. What is missing stays missing.
 */
export function CareerResumePreview({ name, summary, items, pending }: CareerResumePreviewProps) {
  const { t } = useLanguage();
  const experiences = groupCareerProfileItems(items);
  const entries = careerSectionEntries(items);
  const pendingJobs: PreviewJob[] = (pending?.jobs ?? [])
    .filter((facts) => Object.values(facts).some((value) => value?.trim()))
    .map((facts) => ({
      employer: facts.employer ?? undefined,
      jobTitle: facts.job_title ?? undefined,
      startDate: facts.start_date ?? undefined,
      endDate: facts.end_date ?? undefined,
      responsibilities: facts.responsibilities ?? undefined,
    }));
  const sections = CAREER_SECTION_KINDS.map((kind) => {
    const own = entries.filter((item) => item.kind === kind);
    // The server skips an entry the profile already has, so it is not news.
    const known = new Set(own.map((item) => item.entry.trim().toLowerCase()));
    const found = (pending?.sections?.[kind] ?? [])
      .map((entry) => entry.trim())
      .filter((entry) => entry && !known.has(entry.toLowerCase()));
    return { kind, own, found };
  }).filter(({ own, found }) => own.length > 0 || found.length > 0);
  const isEmpty =
    !summary && pendingJobs.length === 0 && experiences.length === 0 && sections.length === 0;
  const pendingLabel = (
    <p className="mb-1 text-xs font-medium text-muted-foreground">
      {t('careerInterview.previewPending')}
    </p>
  );

  return (
    <Card
      role="region"
      aria-label={t('careerInterview.previewTitle')}
      className="min-h-[420px] p-6 sm:p-8"
    >
      {name ? (
        <p className="break-words text-xl font-bold uppercase tracking-wide text-primary">{name}</p>
      ) : null}
      <div className="mt-3 border-b-2 border-primary" />

      {isEmpty ? (
        <p className="mt-6 text-sm italic text-muted-foreground">
          {t('careerInterview.previewEmpty')}
        </p>
      ) : null}

      {summary ? (
        <>
          <h3 className={headingClass}>{t('careerProfile.summary')}</h3>
          <p className="mt-2 whitespace-pre-line break-words text-sm">{summary}</p>
        </>
      ) : null}

      {pendingJobs.length > 0 || experiences.length > 0 ? (
        <h3 className={headingClass}>{t('careerProfile.workExperience')}</h3>
      ) : null}
      {experiences.map((experience) => (
        <article key={experience.originProposalId} className="mt-3">
          <Job job={experience} />
        </article>
      ))}
      {pendingJobs.map((job, index) => (
        <article key={index} data-testid="preview-pending" className={pendingClass}>
          {pendingLabel}
          <Job job={job} />
        </article>
      ))}

      {sections.map(({ kind, own, found }) => (
        <section key={kind}>
          <h3 className={headingClass}>{t(CAREER_SECTION_TITLES[kind])}</h3>
          {own.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 break-words pl-5 text-sm">
              {own.map((item) => (
                <li key={item.originProposalId}>{item.entry}</li>
              ))}
            </ul>
          ) : null}
          {found.length > 0 ? (
            <div data-testid="preview-pending" className={pendingClass}>
              {pendingLabel}
              <ul className="list-disc space-y-1 break-words pl-5 text-sm">
                {found.map((entry, index) => (
                  <li key={index}>{entry}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ))}
    </Card>
  );
}
