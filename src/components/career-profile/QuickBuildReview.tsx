import { useId } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage, type TranslationKey } from '@/contexts/LanguageContext';
import { CAREER_SECTION_KINDS } from '@/lib/career-profile';
import type { QuickBuildBatch } from '@/lib/quick-build-draft';
import type { CareerFactField, CareerSectionKind } from '@/types';

const FIELDS: { field: CareerFactField; label: TranslationKey }[] = [
  { field: 'job_title', label: 'careerInterview.fieldJobTitle' },
  { field: 'employer', label: 'careerInterview.fieldEmployer' },
  { field: 'start_date', label: 'careerInterview.fieldStartDate' },
  { field: 'end_date', label: 'careerInterview.fieldEndDate' },
  { field: 'responsibilities', label: 'careerInterview.fieldResponsibilities' },
];

const SECTION_TITLES: Record<CareerSectionKind, TranslationKey> = {
  education: 'careerProfile.sectionEducation',
  training: 'careerProfile.sectionTraining',
  languages: 'careerProfile.sectionLanguages',
  skills: 'careerProfile.sectionSkills',
};

interface QuickBuildReviewProps {
  batch: QuickBuildBatch;
  onChange: (batch: QuickBuildBatch) => void;
  disabled: boolean;
  experienceError: (index: number, field: CareerFactField) => string | undefined;
  sectionError: (kind: CareerSectionKind) => string | undefined;
}

/** Everything found in the pasted text, editable before it is confirmed. */
export function QuickBuildReview({
  batch,
  onChange,
  disabled,
  experienceError,
  sectionError,
}: QuickBuildReviewProps) {
  const { t } = useLanguage();
  const baseId = useId();

  const control = (
    id: string,
    label: string,
    value: string,
    onValue: (value: string) => void,
    error: string | undefined,
    rows?: number,
  ) => {
    const props = {
      id,
      value,
      disabled,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `${id}-error` : undefined,
      className: error ? 'border-destructive' : undefined,
    };
    return (
      <div key={id} className={`space-y-1 ${rows ? 'sm:col-span-2' : ''}`}>
        <Label htmlFor={id}>{label}</Label>
        {rows ? (
          <Textarea {...props} rows={rows} onChange={(event) => onValue(event.target.value)} />
        ) : (
          <Input {...props} onChange={(event) => onValue(event.target.value)} />
        )}
        {error ? (
          <p id={`${id}-error`} className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {batch.experiences.map((experience, index) => {
        const title = t('quickBuild.job', { number: index + 1 });
        return (
          <fieldset key={index} className="rounded-lg border p-4">
            <legend className="px-1 text-sm font-semibold">{title}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {FIELDS.map(({ field, label }) =>
                control(
                  `${baseId}-${index}-${field}`,
                  t(label),
                  experience[field] ?? '',
                  (value) =>
                    onChange({
                      ...batch,
                      experiences: batch.experiences.map((one, i) =>
                        i === index ? { ...one, [field]: value } : one,
                      ),
                    }),
                  experienceError(index, field),
                  field === 'responsibilities' ? 5 : undefined,
                ),
              )}
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-3"
              disabled={disabled}
              aria-label={t('quickBuild.removeJob', { job: title })}
              onClick={() =>
                onChange({
                  ...batch,
                  experiences: batch.experiences.filter((_, i) => i !== index),
                })
              }
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {t('quickBuild.remove')}
            </Button>
          </fieldset>
        );
      })}
      {CAREER_SECTION_KINDS.filter((kind) => batch.sections[kind].length > 0).map((kind) =>
        control(
          `${baseId}-${kind}`,
          t('quickBuild.sectionLabel', { section: t(SECTION_TITLES[kind]) }),
          batch.sections[kind].join('\n'),
          // Kept as typed: trimming here would swallow spaces and new lines.
          (value) =>
            onChange({ ...batch, sections: { ...batch.sections, [kind]: value.split('\n') } }),
          sectionError(kind),
          Math.min(8, Math.max(3, batch.sections[kind].length)),
        ),
      )}
    </div>
  );
}
