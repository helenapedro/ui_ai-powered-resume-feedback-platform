import { Check, Circle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { isDeclined, type CareerTopic } from '@/lib/career-topics';

interface CareerFactChecklistProps {
  topic: CareerTopic;
  facts: Record<string, string>;
}

/** What the interview already knows, and what it will still ask. */
export function CareerFactChecklist({ topic, facts }: CareerFactChecklistProps) {
  const { t } = useLanguage();
  const title = t(topic.section ? 'careerTopic.factsTitle' : 'careerInterview.factsTitle');

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <ul aria-label={title} className="flex flex-wrap gap-2">
        {topic.fields.map(({ key, label }) => {
          const isKnown = Boolean(facts[key]);
          const Icon = isKnown ? Check : Circle;
          return (
            <li
              key={key}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                isKnown ? 'border-primary font-medium text-primary' : 'text-muted-foreground'
              }`}
            >
              <Icon className="h-3 w-3" aria-hidden />
              {t(label)}
              {isDeclined(facts[key]) ? (
                <span>({t('careerTopic.noneGiven')})</span>
              ) : (
                <span className="sr-only">
                  {t(isKnown ? 'careerInterview.factKnown' : 'careerInterview.factMissing')}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
