import { Card } from '@/components/ui/card';
import { useLanguage, type TranslationKey } from '@/contexts/LanguageContext';
import {
  CAREER_SECTION_KINDS,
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

const SECTION_TITLES: Record<CareerSectionKind, TranslationKey> = {
  education: 'careerProfile.sectionEducation',
  training: 'careerProfile.sectionTraining',
  languages: 'careerProfile.sectionLanguages',
  skills: 'careerProfile.sectionSkills',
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

interface CareerResumePreviewProps {
  name: string | null;
  summary: string | null;
  items: CareerProfileItemResponse[];
  /** Facts of the job being discussed, by field key. Not confirmed yet. */
  pendingFacts: Record<string, string> | null;
}

/**
 * The confirmed profile laid out as a resume, plus the job being discussed,
 * dashed until it is confirmed. What is missing stays missing.
 */
export function CareerResumePreview({ name, summary, items, pendingFacts }: CareerResumePreviewProps) {
  const { t } = useLanguage();
  const experiences = groupCareerProfileItems(items);
  const entries = careerSectionEntries(items);
  const pending: PreviewJob | null =
    pendingFacts && Object.values(pendingFacts).some(Boolean)
      ? {
          employer: pendingFacts.employer,
          jobTitle: pendingFacts.job_title,
          startDate: pendingFacts.start_date,
          endDate: pendingFacts.end_date,
          responsibilities: pendingFacts.responsibilities,
        }
      : null;
  const isEmpty = !summary && !pending && experiences.length === 0 && entries.length === 0;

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

      {pending || experiences.length > 0 ? (
        <h3 className={headingClass}>{t('careerProfile.workExperience')}</h3>
      ) : null}
      {experiences.map((experience) => (
        <article key={experience.originProposalId} className="mt-3">
          <Job job={experience} />
        </article>
      ))}
      {pending ? (
        <article
          data-testid="preview-pending"
          className="mt-3 rounded-md border-2 border-dashed border-primary/40 bg-muted/50 p-3"
        >
          <p className="mb-1 text-xs font-medium text-muted-foreground">
            {t('careerInterview.previewPending')}
          </p>
          <Job job={pending} />
        </article>
      ) : null}

      {CAREER_SECTION_KINDS.map((kind) => {
        const own = entries.filter((item) => item.kind === kind);
        return own.length > 0 ? (
          <section key={kind}>
            <h3 className={headingClass}>{t(SECTION_TITLES[kind])}</h3>
            <ul className="mt-2 list-disc space-y-1 break-words pl-5 text-sm">
              {own.map((item) => (
                <li key={item.originProposalId}>{item.entry}</li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </Card>
  );
}
