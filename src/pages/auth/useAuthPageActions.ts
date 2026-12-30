import { useCallback, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import { useToast } from '@/hooks/use-toast';
import { userService } from '@/services/users';
import { sessionService } from '@/services/session';
import { useLanguage, type TranslationKey } from '@/contexts/LanguageContext';
import { errorText } from '@/lib/server-errors';
import { MIN_PASSWORD_LENGTH, type AuthTaskMessages } from './constants';
import { getFormValue, getRegisterValidationError } from './utils';

type UseAuthPageActionsParams = {
  redirectTo: string;
};

export function useAuthPageActions({ redirectTo }: UseAuthPageActionsParams) {
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const { login, register, loginWithGoogle, reactivate } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();

  const showErrorToast = useCallback(
    (title: TranslationKey, error: unknown, fallbackError: TranslationKey) => {
      toast({
        title: t(title),
        description: errorText(error, t, fallbackError),
        variant: 'destructive',
      });
    },
    [t, toast]
  );

  const runAuthTask = useCallback(
    async (action: () => Promise<void>, messages: AuthTaskMessages) => {
      setIsLoading(true);
      try {
        await action();
        toast({
          title: t(messages.successTitle),
          description: t(messages.successDescription),
        });
        navigate(redirectTo);
      } catch (error) {
        showErrorToast(messages.errorTitle, error, messages.fallbackError);
      } finally {
        setIsLoading(false);
      }
    },
    [navigate, redirectTo, showErrorToast, t, toast]
  );

  const decodeGoogleName = useCallback((idToken: string): string | null => {
    try {
      const payloadPart = idToken.split('.')[1];
      if (!payloadPart) return null;
      const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
      const payload = JSON.parse(atob(padded)) as { name?: string; given_name?: string };
      const name = payload.name?.trim() || payload.given_name?.trim() || '';
      return name || null;
    } catch {
      return null;
    }
  }, []);

  const trySetGoogleFullName = useCallback(async (idToken: string) => {
    const googleName = decodeGoogleName(idToken);
    if (!googleName) return;

    const isAccountReplaced = sessionService.watchAccount();
    try {
      const me = await userService.getMe();
      if (isAccountReplaced()) return;
      if (!me.fullName || !me.fullName.trim()) {
        await userService.updateMe({ fullName: googleName });
      }
    } catch {
      return;
    }
  }, [decodeGoogleName]);

  const handleGoogleCredential = useCallback(
    async (idToken: string) => {
      setIsGoogleLoading(true);
      try {
        await loginWithGoogle(idToken);
        await trySetGoogleFullName(idToken);
        toast({
          title: t('auth.googleSuccessTitle'),
          description: t('auth.welcomeBack'),
        });
        navigate(redirectTo);
      } catch (error) {
        showErrorToast('auth.googleErrorTitle', error, 'auth.googleErrorDescription');
      } finally {
        setIsGoogleLoading(false);
      }
    },
    [loginWithGoogle, navigate, redirectTo, showErrorToast, t, toast, trySetGoogleFullName]
  );

  const handleLogin = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const email = getFormValue(formData, 'email');
      const password = getFormValue(formData, 'password');

      await runAuthTask(() => login(email, password), {
        successTitle: 'auth.loginSuccessTitle',
        successDescription: 'auth.welcomeBack',
        errorTitle: 'auth.loginErrorTitle',
        fallbackError: 'auth.invalidCredentials',
      });
    },
    [login, runAuthTask]
  );

  const handleRegister = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const email = getFormValue(formData, 'email');
      const password = getFormValue(formData, 'password');
      const confirmPassword = getFormValue(formData, 'confirmPassword');
      const validationError = getRegisterValidationError(password, confirmPassword);

      if (validationError) {
        toast({
          title: t('auth.registerInvalidTitle'),
          description: t(validationError, { min: MIN_PASSWORD_LENGTH }),
          variant: 'destructive',
        });
        return;
      }

      await runAuthTask(() => register(email, password), {
        successTitle: 'auth.registerSuccessTitle',
        successDescription: 'auth.registerSuccessDescription',
        errorTitle: 'auth.registerErrorTitle',
        fallbackError: 'auth.registerErrorDescription',
      });
    },
    [register, runAuthTask, t, toast]
  );

  const handleReactivate = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const email = getFormValue(formData, 'email');
      const password = getFormValue(formData, 'password');

      await runAuthTask(() => reactivate(email, password), {
        successTitle: 'auth.reactivateSuccessTitle',
        successDescription: 'auth.reactivateSuccessDescription',
        errorTitle: 'auth.reactivateErrorTitle',
        fallbackError: 'auth.reactivateErrorDescription',
      });
    },
    [reactivate, runAuthTask]
  );

  return {
    isLoading,
    isGoogleLoading,
    handleLogin,
    handleRegister,
    handleReactivate,
    handleGoogleCredential,
    showMissingGoogleCredentialError: () =>
      showErrorToast(
        'auth.googleErrorTitle',
        null,
        'auth.googleNoToken'
      ),
  };
}
