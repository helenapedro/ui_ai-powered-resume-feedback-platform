import { act, cleanup, configure, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import App from '@/App';

// A busy machine must not fail a test that would pass a moment later.
configure({ asyncUtilTimeout: 8000 });

export const user = userEvent.setup();

export function openApp(path = '/auth') {
  window.history.replaceState(null, '', path);
  return render(<App />);
}

/**
 * Like F5: the page's memory is gone, storage and address stay. Only the
 * session module is reloaded; what else it held dies with the screen.
 */
export async function reloadInNewMemory(path = window.location.pathname + window.location.search) {
  cleanup();
  vi.resetModules();
  const { default: FreshApp } = await import('@/App');
  window.history.replaceState(null, '', path);
  return render(<FreshApp />);
}

/** Like the browser's back button or an in-app link: no reload. */
export function goTo(path: string) {
  act(() => {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
}

/**
 * An interview opened by deep link. Without a session id the page starts
 * one on mount, which never completes under StrictMode's double mount.
 */
export const interviewOf = (name: string) =>
  `/career-profile/interview?sessionId=${name}-session`;

/** Another tab: its own memory, the same localStorage. */
export async function openOtherTab() {
  vi.resetModules();
  const { authService } = await import('@/services/auth');
  return {
    signIn: (name: string) =>
      authService.login({ email: `${name}@example.com`, password: 'correct-password' }),
    signOut: () => authService.logout(),
  };
}

/** Browsers tell the other tabs about a storage change a bit later. */
export const deliverStorageEvent = () => window.dispatchEvent(new StorageEvent('storage'));

/** Pastes, because typing re-renders the whole app for every key. */
export async function enterText(element: Element, text: string) {
  await user.click(element);
  await user.paste(text);
}

export const clickButton = async (name: string | RegExp) =>
  // hidden skips a slow visibility check on every element.
  user.click((await screen.findAllByRole('button', { name, hidden: true }))[0]);

export const composer = async () =>
  (await screen.findByPlaceholderText('Describe your work experience...')) as HTMLTextAreaElement;

const FORMS = {
  login: { tab: 'Sign In', submit: 'Enter Workspace' },
  register: { tab: 'Create Account', submit: 'Create Workspace' },
  reactivate: { tab: 'Reactivate', submit: 'Restore Access' },
};

export async function submitForm(
  form: keyof typeof FORMS,
  name: string,
  password = 'correct-password',
) {
  if (!screen.queryByRole('tab', { name: 'Sign In', hidden: true })) {
    await clickButton('Continue with Email');
  }
  await user.click(await screen.findByRole('tab', { name: FORMS[form].tab, hidden: true }));
  const field = (suffix: string) => document.getElementById(`${form}-${suffix}`)!;
  await waitFor(() => {
    if (!field('email')) throw new Error(`${form} form not open`);
  });
  for (const input of [field('email'), field('password')]) await user.clear(input);
  await enterText(field('email'), `${name}@example.com`);
  await enterText(field('password'), password);
  if (form === 'register') await enterText(field('confirm'), password);
  await clickButton(FORMS[form].submit);
}

export const signIn = async (name: string) => {
  await submitForm('login', name);
  await screen.findByText(`${name} resume`);
};

export const signOut = () => clickButton('Sign out');

/** Everything a person could read on screen, input values included. */
export function visibleText(): string {
  const values = [
    ...document.querySelectorAll<HTMLInputElement>('input, textarea'),
  ].map((element) => element.value);
  return [document.body.textContent, ...values].join('\n');
}
