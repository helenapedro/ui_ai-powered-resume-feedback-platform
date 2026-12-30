import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileText, Mail, ArrowLeft, Settings, BrainCircuit, Eye, History, Share2, Sparkles, Briefcase } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useAuth } from '@/contexts/useAuth';
import { AuthFormTabs } from '@/pages/auth/AuthFormTabs';
import { DEFAULT_REDIRECT } from '@/pages/auth/constants';
import { useAuthPageActions } from '@/pages/auth/useAuthPageActions';
import { useGoogleGsiButton } from '@/pages/auth/useGoogleGsiButton';
import { userService, type UserProfile } from '@/services/users';
import { useLanguage } from '@/contexts/LanguageContext';
import { LegalLinks } from '@/components/LegalLinks';
import handshakeFeaturedImage from '../../docs/project-images/handshake_featured.png';

/** Rebuilt when the account changes: it shows the current account's profile. */
export default function Auth() {
  const { accountEpoch } = useAuth();
  return <AuthPage key={accountEpoch} />;
}

function AuthPage() {
  const { language, setLanguage, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || DEFAULT_REDIRECT;
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const { user, isAuthenticated, logout } = useAuth();
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const googleButtonRef = useRef<HTMLDivElement>(null);

  const {
    isLoading,
    isGoogleLoading,
    handleLogin,
    handleRegister,
    handleReactivate,
    handleGoogleCredential,
    showMissingGoogleCredentialError,
  } = useAuthPageActions({ redirectTo });

  const googleAuth = useGoogleGsiButton({
    clientId: googleClientId,
    containerRef: googleButtonRef,
    onCredential: handleGoogleCredential,
    onMissingCredential: showMissingGoogleCredentialError,
  });

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      if (!isAuthenticated) {
        setProfile(null);
        return;
      }

      try {
        const data = await userService.getMe();
        if (!cancelled) {
          setProfile(data);
        }
      } catch {
        if (!cancelled) {
          setProfile(null);
        }
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const profileLabel = profile?.fullName || user?.email?.split('@')[0] || 'Resume Feedback';
  const profileInitials = useMemo(
    () =>
      profile?.fullName
        ? profile.fullName
            .split(' ')
            .map((name) => name[0])
            .join('')
            .toUpperCase()
            .slice(0, 2)
        : (user?.email?.[0] || 'R').toUpperCase(),
    [profile?.fullName, user?.email]
  );

  const handleRemoveSavedProfile = () => {
    logout();
    setProfile(null);
    setShowEmailForm(false);
  };

  const copy = language === 'pt'
    ? {
        badge: 'Revisão de CV com IA e histórico de versões',
        intro: 'Carregue drafts, acompanhe feedback, recolha comentários e partilhe a versão exata em revisão.',
        featured: 'Destacado no Handshake AI Showcase',
        featuredDescription: 'Projeto destacado no showcase de IA da Handshake pela abordagem de revisão de CV com versões.',
        removeProfilesTitle: 'Remover perfis deste navegador',
        removeProfilesDescription: 'Remova o acesso guardado neste dispositivo. Pode entrar novamente a qualquer momento.',
        remove: 'Remover',
        noSavedProfile: 'Nenhum perfil guardado foi encontrado neste navegador.',
        workspaceTitle: 'Entrar no workspace',
        workspaceDescription: 'Entre para gerir CVs, versões, feedback e revisões partilhadas.',
        google: 'Continuar com Google',
        email: 'Continuar com email',
        back: 'Voltar',
        language: 'EN',
        feedbackTitle: 'Feedback ligado à versão',
        feedbackDescription: 'Cada revisão fica ligada a uma versão específica do CV.',
        progressTitle: 'Progresso entre drafts',
        progressDescription: 'Compare o que melhorou, o que continua fraco e o que apareceu de novo.',
        previewTitle: 'Contexto num só lugar',
        previewDescription: 'Pré-visualização, download, comentários e histórico ficam juntos.',
        shareTitle: 'Partilha controlada',
        shareDescription: 'Crie links de revisão, controle acesso e revogue quando necessário.',
        careerTitle: 'Crie o seu perfil de carreira',
        careerDescription: 'Ainda não tem um CV? Responda a algumas perguntas e o agente cria o seu perfil por si.',
        careerIntro: 'Ainda não tem um CV? ',
        careerIntroSuffix: '.',
      }
    : {
        badge: 'AI Resume Review with Version Tracking',
        intro: 'Upload drafts, track feedback, collect comments, and share the exact version under review.',
        featured: 'Featured in the Handshake AI Showcase',
        featuredDescription: 'Featured project in Handshake AI Showcase for version-aware AI resume review.',
        removeProfilesTitle: 'Remove profiles from this browser',
        removeProfilesDescription: 'Remove saved access on this device. You can sign in again at any time.',
        remove: 'Remove',
        noSavedProfile: 'No saved profile was found in this browser.',
        workspaceTitle: 'Enter your workspace',
        workspaceDescription: 'Sign in to manage resumes, versions, feedback, and shared reviews.',
        google: 'Continue with Google',
        email: 'Continue with Email',
        back: 'Back',
        language: 'PT',
        feedbackTitle: 'Feedback tied to the version',
        feedbackDescription: 'Each review stays connected to the exact resume draft it was generated for.',
        progressTitle: 'Progress across drafts',
        progressDescription: 'Compare what improved, what still needs work, and what appeared in the new version.',
        previewTitle: 'Context in one place',
        previewDescription: 'Preview, download, comments, and version history stay together.',
        shareTitle: 'Controlled sharing',
        shareDescription: 'Create review links, control access, and revoke them when needed.',
        careerTitle: 'Build your career profile',
        careerDescription: 'No resume yet? Answer a few questions and the agent builds your profile for you.',
        careerIntro: 'No resume yet? ',
        careerIntroSuffix: ' instead.',
      };

  // The route guard drops the destination for logged-out visitors, but the
  // Auth page honours ?redirect= on every sign-in path, so a logged-out
  // visitor signs in and lands on the interview, while a signed-in visitor
  // goes straight there.
  const careerTarget = isAuthenticated ? '/career-profile/interview' : '/?redirect=/career-profile/interview';

  const aboutItems: { icon: typeof Sparkles; title: string; description: string; to?: string }[] = [
    { icon: Sparkles, title: copy.feedbackTitle, description: copy.feedbackDescription },
    { icon: History, title: copy.progressTitle, description: copy.progressDescription },
    { icon: Eye, title: copy.previewTitle, description: copy.previewDescription },
    { icon: Share2, title: copy.shareTitle, description: copy.shareDescription },
    { icon: Briefcase, title: copy.careerTitle, description: copy.careerDescription, to: careerTarget },
  ];

  return (
    <main className="min-h-screen bg-background">
      <div className="flex min-h-screen flex-col">
        <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.76fr)]">
          <section className="relative hidden min-h-[calc(100vh-128px)] flex-col overflow-hidden border-r bg-background px-12 py-10 lg:flex">
            <Link to="/" className="flex w-fit items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <FileText className="h-6 w-6" />
              </div>
              <span className="text-lg font-bold text-primary">Resume Feedback</span>
            </Link>

            <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-8">
              <div className="w-full max-w-3xl space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
                  <BrainCircuit className="h-4 w-4" />
                  {copy.badge}
                </div>

                <p className="max-w-3xl text-2xl leading-9 text-muted-foreground">
                  {copy.intro}
                </p>

                <p className="max-w-3xl text-lg leading-7 text-muted-foreground">
                  {copy.careerIntro}
                  <Link to={careerTarget} className="font-medium text-primary hover:underline">
                    {copy.careerTitle}
                  </Link>
                  {copy.careerIntroSuffix}
                </p>
              </div>

              <div className="w-full">
                <img
                  src={handshakeFeaturedImage}
                  alt="Handshake AI Showcase featuring Resume Feedback"
                  className="mx-auto w-full max-w-[760px] rounded-xl border bg-muted/20 shadow-2xl"
                />
                <p className="mt-5 text-center text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                  {copy.featured}
                </p>
              </div>
            </div>
          </section>

          <section className="relative flex min-h-screen items-start justify-center px-5 pb-8 pt-20 lg:min-h-[calc(100vh-128px)] lg:items-center lg:px-12 lg:py-8">
          <Dialog>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-5 top-5 h-11 w-11 rounded-full lg:right-8 lg:top-8"
                aria-label={t('auth.profileSettings')}
              >
                <Settings className="h-6 w-6" />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl rounded-2xl p-8">
              <DialogHeader>
                <DialogTitle className="text-2xl">{copy.removeProfilesTitle}</DialogTitle>
                <DialogDescription>
                  {copy.removeProfilesDescription}
                </DialogDescription>
              </DialogHeader>
              {isAuthenticated ? (
                <div className="mt-4 rounded-lg border p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="h-12 w-12 border bg-muted">
                        <AvatarImage src={profile?.avatarUrl || undefined} alt={profileLabel} />
                        <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
                          {profile?.avatarUrl ? profileInitials : <FileText className="h-5 w-5" />}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{profileLabel}</p>
                        <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
                      </div>
                    </div>
                    <Button type="button" variant="outline" onClick={handleRemoveSavedProfile}>
                      {copy.remove}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
                  {copy.noSavedProfile}
                </div>
              )}
            </DialogContent>
          </Dialog>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="absolute left-5 top-5 h-10 lg:left-auto lg:right-24 lg:top-8"
            onClick={() => setLanguage(language === 'en' ? 'pt' : 'en')}
          >
            {copy.language}
          </Button>

          <div className="w-full max-w-md space-y-6">
            <div className="text-center">
              <Avatar className="mx-auto mb-3 h-16 w-16 border bg-muted shadow-sm sm:h-20 sm:w-20">
                <AvatarImage src={profile?.avatarUrl || undefined} alt={profileLabel} />
                <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                  {profile?.avatarUrl ? profileInitials : <FileText className="h-7 w-7 sm:h-8 sm:w-8" />}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-xl font-bold text-foreground sm:text-2xl">{profileLabel}</h2>
            </div>

            <Card className="border bg-background shadow-sm">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl">{copy.workspaceTitle}</CardTitle>
                <CardDescription>
                  {copy.workspaceDescription}
                </CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-8 sm:px-8">
                {!showEmailForm ? (
                  <div className="space-y-3">
                    {googleClientId && (
                      <div className={isGoogleLoading ? 'pointer-events-none opacity-70' : ''}>
                        <div ref={googleButtonRef} className="flex min-h-14 w-full justify-center" />
                        {!googleAuth.isReady && (
                          <p className="mt-2 text-center text-xs text-muted-foreground">{copy.google}</p>
                        )}
                      </div>
                    )}

                    <Button
                      className="h-14 w-full gap-3 text-base"
                      onClick={() => setShowEmailForm(true)}
                    >
                      <Mail className="h-5 w-5" />
                      {copy.email}
                    </Button>
                  </div>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mb-4 -ml-2 gap-1 text-muted-foreground"
                      onClick={() => setShowEmailForm(false)}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      {copy.back}
                    </Button>
                    <AuthFormTabs
                      isLoading={isLoading}
                      onLogin={handleLogin}
                      onRegister={handleRegister}
                      onReactivate={handleReactivate}
                    />
                  </>
                )}
                <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
                  {language === 'pt' ? (
                    <>
                      Ao continuar, concorda com os{' '}
                      <Link to="/terms" className="font-medium text-primary hover:underline">
                        Termos de Serviço
                      </Link>{' '}
                      e confirma que leu a{' '}
                      <Link to="/privacy" className="font-medium text-primary hover:underline">
                        Política de Privacidade
                      </Link>
                      .
                    </>
                  ) : (
                    <>
                      By continuing, you agree to the{' '}
                      <Link to="/terms" className="font-medium text-primary hover:underline">
                        Terms of Service
                      </Link>{' '}
                      and confirm that you have read the{' '}
                      <Link to="/privacy" className="font-medium text-primary hover:underline">
                        Privacy Policy
                      </Link>
                      .
                    </>
                  )}
                </p>
              </CardContent>
            </Card>

            <section id="about-mobile" className="rounded-lg border bg-background p-4 shadow-sm lg:hidden">
              <div className="grid gap-2">
                {aboutItems.map((item) =>
                  item.to ? (
                    <Link key={item.title} to={item.to} className="flex items-center gap-2 rounded-md border bg-muted/20 p-3">
                      <item.icon className="h-4 w-4 shrink-0 text-primary" />
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                    </Link>
                  ) : (
                    <div key={item.title} className="flex items-center gap-2 rounded-md border bg-muted/20 p-3">
                      <item.icon className="h-4 w-4 shrink-0 text-primary" />
                      <p className="text-sm font-medium text-foreground">{item.title}</p>
                    </div>
                  ),
                )}
              </div>
            </section>
          </div>
          </section>
        </div>

        <footer id="about" className="hidden border-t bg-background px-8 py-4 lg:block">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
            {aboutItems.map((item) =>
              item.to ? (
                <Link key={item.title} to={item.to} className="flex items-center gap-2 whitespace-nowrap font-medium text-primary hover:underline">
                  <item.icon className="h-4 w-4 text-primary" />
                  {item.title}
                </Link>
              ) : (
                <span key={item.title} className="flex items-center gap-2 whitespace-nowrap">
                  <item.icon className="h-4 w-4 text-primary" />
                  {item.title}
                </span>
              ),
            )}
          </div>
          <LegalLinks className="mt-3" />
        </footer>
      </div>
    </main>
  );
}
