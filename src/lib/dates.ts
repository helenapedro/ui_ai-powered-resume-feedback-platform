import { format, formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';

type Language = 'en' | 'pt';

export function formatDate(value: string, language: Language) {
  const date = new Date(value);
  return language === 'pt' ? format(date, 'd MMM yyyy', { locale: pt }) : format(date, 'MMM dd, yyyy');
}

export function formatDateTime(value: string, language: Language) {
  return `${formatDate(value, language)} ${format(new Date(value), 'HH:mm')}`;
}

export function formatTimeAgo(value: string, language: Language) {
  return formatDistanceToNow(new Date(value), {
    addSuffix: true,
    locale: language === 'pt' ? pt : undefined,
  });
}
