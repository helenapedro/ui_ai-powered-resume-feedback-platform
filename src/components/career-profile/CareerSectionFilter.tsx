import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { CAREER_SECTION_KINDS, CAREER_SECTION_TITLES } from '@/lib/career-profile';
import type { CareerSectionKind } from '@/types';

export type CareerFilter = 'all' | 'experience' | CareerSectionKind;

interface CareerSectionFilterProps {
  value: CareerFilter;
  counts: Record<CareerFilter, number>;
  onChange: (value: CareerFilter) => void;
}

/** Shows one section of the profile at a time, or all of them. */
export function CareerSectionFilter({ value, counts, onChange }: CareerSectionFilterProps) {
  const { t } = useLanguage();
  const labels: Record<CareerFilter, string> = {
    all: t('careerProfile.filterAll'),
    experience: t('careerProfile.workExperience'),
    ...(Object.fromEntries(
      CAREER_SECTION_KINDS.map((kind) => [kind, t(CAREER_SECTION_TITLES[kind])]),
    ) as Record<CareerSectionKind, string>),
  };

  return (
    <div role="group" aria-label={t('careerProfile.filterLabel')} className="flex flex-wrap gap-2">
      {(['all', 'experience', ...CAREER_SECTION_KINDS] as CareerFilter[]).map((option) => (
        <Button
          key={option}
          type="button"
          size="sm"
          variant={value === option ? 'default' : 'outline'}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className="h-8 rounded-full"
        >
          {labels[option]} ({counts[option]})
        </Button>
      ))}
    </div>
  );
}
