import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ClipboardPaste, MessagesSquare } from 'lucide-react';
import { GuidedInterview } from '@/components/career-profile/GuidedInterview';
import { QuickBuild } from '@/components/career-profile/QuickBuild';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';

const MODES = [
  {
    mode: 'quick',
    icon: ClipboardPaste,
    title: 'quickBuild.modeQuick',
    hint: 'quickBuild.modeQuickHint',
  },
  {
    mode: 'guided',
    icon: MessagesSquare,
    title: 'quickBuild.modeGuided',
    hint: 'quickBuild.modeGuidedHint',
  },
] as const;

/**
 * Two ways to fill the career profile. The address keeps the choice, and a
 * link to a session always opens the interview. The interview is mounted only
 * when chosen, because mounting it starts a session on the server.
 */
export default function CareerInterview() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const current =
    searchParams.has('sessionId') || searchParams.get('mode') === 'guided' ? 'guided' : 'quick';
  const choose = (mode: 'quick' | 'guided') => {
    if (mode !== current) setSearchParams({ mode });
  };

  return (
    <div className="min-h-dvh bg-muted/40">
      <Header />
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:py-10">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link to="/career-profile">
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('careerInterview.backToProfile')}
          </Link>
        </Button>
        <div className="mb-6 space-y-2">
          <h1 className="text-2xl font-bold">{t('quickBuild.pageTitle')}</h1>
          <p className="text-sm text-muted-foreground">{t('quickBuild.pageDescription')}</p>
        </div>
        <div
          role="group"
          aria-label={t('quickBuild.modeLabel')}
          className="mb-6 grid gap-3 sm:max-w-2xl sm:grid-cols-2"
        >
          {MODES.map(({ mode, icon: Icon, title, hint }) => (
            <button
              key={mode}
              type="button"
              aria-pressed={current === mode}
              onClick={() => choose(mode)}
              className={`flex items-start gap-3 rounded-lg border bg-card p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                current === mode ? 'border-primary ring-1 ring-primary' : 'hover:bg-accent'
              }`}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <span>
                <span className="block text-sm font-semibold">{t(title)}</span>
                <span className="block text-sm text-muted-foreground">{t(hint)}</span>
              </span>
            </button>
          ))}
        </div>
        {current === 'guided' ? (
          <GuidedInterview />
        ) : (
          <QuickBuild onGoGuided={() => choose('guided')} />
        )}
      </main>
    </div>
  );
}
