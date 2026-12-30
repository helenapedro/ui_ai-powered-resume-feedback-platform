import type { TranslationKey } from '@/contexts/LanguageContext';
import { MIN_PASSWORD_LENGTH } from './constants';

export function getFormValue(formData: FormData, field: string): string {
  const value = formData.get(field);
  return typeof value === 'string' ? value.trim() : '';
}

export function getRegisterValidationError(password: string, confirmPassword: string): TranslationKey | null {
  if (password !== confirmPassword) {
    return 'auth.passwordMismatch';
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return 'auth.passwordTooShort';
  }

  return null;
}
