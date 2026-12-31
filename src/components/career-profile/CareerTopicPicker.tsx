import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { CAREER_TOPICS, type CareerTopic } from '@/lib/career-topics';

interface CareerTopicPickerProps {
  /** Null while an interview opened by link is still loading. */
  value: CareerTopic | null;
  disabled: boolean;
  onChange: (topic: CareerTopic) => void;
}

/** What to talk about in the guided interview. */
export function CareerTopicPicker({ value, disabled, onChange }: CareerTopicPickerProps) {
  const { t } = useLanguage();

  return (
    <div className="mb-6 space-y-2">
      <p id="career-topic-label" className="text-sm font-medium">
        {t('careerTopic.label')}
      </p>
      <div role="group" aria-labelledby="career-topic-label" className="flex flex-wrap gap-2">
        {CAREER_TOPICS.map((option) => (
          <Button
            key={option.topic}
            type="button"
            size="sm"
            variant={value === option ? 'default' : 'outline'}
            aria-pressed={value === option}
            disabled={disabled}
            onClick={() => onChange(option)}
            className="h-8 rounded-full"
          >
            {t(option.label)}
          </Button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{t('careerTopic.hint')}</p>
    </div>
  );
}
