import { Check, Circle } from 'lucide-react';
import { useLanguage, type TranslationKey } from '@/contexts/LanguageContext';
import { CAREER_FACT_FIELDS } from '@/features/career-profile/useCareerInterview';
import type { CareerFactField } from '@/types';

const FIELD_LABEL_KEYS: Record<CareerFactField, TranslationKey> = {
  employer: 'careerInterview.fieldEmployer',
  job_title: 'careerInterview.fieldJobTitle',
  start_date: 'careerInterview.fieldStartDate',
  end_date: 'careerInterview.fieldEndDate',
  responsibilities: 'careerInterview.fieldResponsibilities',
};

/** What the interview already knows about this job, and what it will still ask. */
export function CareerFactChecklist({ facts }: { facts: Record<string, string> }) {
  const { t } = useLanguage();

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">{t('careerInterview.factsTitle')}</p>
      <ul aria-label={t('careerInterview.factsTitle')} className="flex flex-wrap gap-2">
        {CAREER_FACT_FIELDS.map((field) => {
          const isKnown = Boolean(facts[field]);
          const Icon = isKnown ? Check : Circle;
          return (
            <li
              key={field}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                isKnown ? 'border-primary font-medium text-primary' : 'text-muted-foreground'
              }`}
            >
              <Icon className="h-3 w-3" aria-hidden />
              {t(FIELD_LABEL_KEYS[field])}
              <span className="sr-only">
                {t(isKnown ? 'careerInterview.factKnown' : 'careerInterview.factMissing')}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
