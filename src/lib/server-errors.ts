import type { TranslationKey } from '@/contexts/LanguageContext';

/** Messages the server sends in English for things people often run into. */
const KNOWN_MESSAGES: Record<string, TranslationKey> = {
  'invalid credentials': 'auth.invalidCredentials',
  'email already exists': 'auth.emailTaken',
  'user disabled': 'auth.accountDisabled',
  'share link not found': 'shared.notFound',
  'share link is no longer valid': 'shared.invalid',
  'share link has expired': 'shared.expired',
  'share link has been revoked': 'shared.revoked',
  'share link usage limit reached': 'shared.limitReached',
  'something went wrong. please try again.': 'errors.general',
};

/** The translated message when there is one, otherwise what the server said. */
export function errorText(error: unknown, t: (key: TranslationKey) => string, fallback: TranslationKey) {
  if (!(error instanceof Error) || !error.message) {
    return t(fallback);
  }
  const known = KNOWN_MESSAGES[error.message.trim().toLowerCase()];
  return known ? t(known) : error.message;
}
