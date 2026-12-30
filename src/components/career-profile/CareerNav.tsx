import { FileText, ListChecks, MessagesSquare } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCareerProfileQuery } from '@/features/career-profile/queries';
import { countCareerEntries } from '@/lib/career-profile';

const PAGES = [
  { path: '/career-profile/interview', icon: MessagesSquare, label: 'careerNav.interviews' },
  { path: '/career-profile', icon: ListChecks, label: 'careerNav.profile' },
  { path: '/career-profile/resumes', icon: FileText, label: 'careerNav.resumes' },
] as const;

/** The three career pages, one step apart. */
export function CareerNav() {
  const { t } = useLanguage();
  const { pathname, search } = useLocation();
  const { data: profile } = useCareerProfileQuery();
  const count = countCareerEntries(profile?.items ?? []);

  return (
    <nav
      aria-label={t('careerNav.label')}
      className="mb-6 flex max-w-full gap-1 overflow-x-auto rounded-lg border bg-card p-1 sm:w-fit"
    >
      {PAGES.map(({ path, icon: Icon, label }) => {
        const isCurrent = pathname === path;
        return (
          <Link
            key={path}
            // The address holds the open interview, so the current page keeps it.
            to={isCurrent ? `${path}${search}` : path}
            aria-current={isCurrent ? 'page' : undefined}
            className={`flex shrink-0 grow items-center justify-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
              isCurrent
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            }`}
          >
            <Icon className="hidden h-4 w-4 sm:block" aria-hidden />
            {t(label)}
            {path === '/career-profile' && count > 0 ? (
              <Badge variant="secondary" className="px-2">
                <span aria-hidden>{count}</span>
                <span className="sr-only">{t('careerNav.confirmedCount', { count })}</span>
              </Badge>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
