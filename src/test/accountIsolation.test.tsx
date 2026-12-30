import { act, cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import {
  composer,
  enterText,
  goTo,
  interviewOf,
  openApp,
  reloadInNewMemory,
  signIn,
  signOut,
  submitForm,
  user,
  visibleText,
} from './appDriver';

/** One tab: what alpha leaves behind must never reach beta. */

const INTERVIEW = interviewOf('alpha');
let api: ReturnType<typeof installFakeApi>;

type GoogleConfig = { callback: (response: { credential: string }) => void };
let google: GoogleConfig | undefined;

const waysIn: Record<string, () => Promise<unknown>> = {
  login: () => submitForm('login', 'beta'),
  register: () => submitForm('register', 'beta'),
  reactivate: () => submitForm('reactivate', 'beta'),
  google: async () => act(async () => google!.callback({ credential: issueToken('beta') })),
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  vi.stubGlobal('google', {
    accounts: {
      id: {
        initialize: (config: GoogleConfig) => (google = config),
        renderButton: () => undefined,
        prompt: () => undefined,
      },
    },
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each(Object.keys(waysIn))('shows nothing of alpha after a sign-in by %s', async (way) => {
  localStorage.setItem('token', issueToken('alpha'));
  openApp(INTERVIEW);
  await enterText(await composer(), 'typed by alpha');
  await user.click(screen.getAllByRole('link', { name: /Resume Feedback/, hidden: true })[0]);
  await screen.findByText('alpha resume');
  await signOut();
  await screen.findByText('Enter your workspace');

  // While beta's own list is loading, a cached list would show.
  const release = api.hold('GET /resumes');
  await waysIn[way]();
  await waitFor(() => expect(window.location.pathname).toBe('/my-resumes'));
  expect(visibleText()).not.toMatch(/alpha/i);
  release();
  await screen.findByText('beta resume');
  expect(visibleText()).not.toMatch(/alpha/i);

  goTo(interviewOf('beta'));
  await screen.findByText('question for beta');
  expect((await composer()).value).toBe('');
  expect(visibleText()).not.toMatch(/alpha/i);
});

it('forgets alpha when beta signs in after an expired session', async () => {
  localStorage.setItem('token', issueToken('alpha'));
  openApp(INTERVIEW);
  await enterText(await composer(), 'typed by alpha');
  api.refuse(localStorage.getItem('token')!);
  await user.keyboard('{Enter}');
  await screen.findByText('Enter your workspace');
  await signIn('beta');
  goTo(interviewOf('beta'));
  await screen.findByText('question for beta');
  expect((await composer()).value).toBe('');
  expect(visibleText()).not.toMatch(/alpha/i);
});

it('does not show beta the draft of alpha after a reload', async () => {
  localStorage.setItem('token', issueToken('alpha'));
  openApp(INTERVIEW);
  await enterText(await composer(), 'typed by alpha');
  localStorage.setItem('token', issueToken('beta'));
  localStorage.removeItem('session-user');
  await reloadInNewMemory(interviewOf('beta'));
  await screen.findByText('question for beta');
  expect((await composer()).value).toBe('');
});

it('does not show anyone a draft saved by the old version without an owner', async () => {
  sessionStorage.setItem('career-interview-draft', 'typed by someone');
  localStorage.setItem('token', issueToken('beta'));
  openApp(interviewOf('beta'));
  expect((await composer()).value).toBe('');
});

it('keeps the sign-in, the draft, and the deep link over a reload', async () => {
  localStorage.setItem('token', issueToken('alpha'));
  openApp(INTERVIEW);
  await enterText(await composer(), 'typed by alpha');
  await reloadInNewMemory();
  await screen.findByText('question for alpha');
  expect((await composer()).value).toBe('typed by alpha');
  expect(api.callsTo('POST /career-profile/sessions')).toEqual([]);
});

it('keeps the language and the pinned resumes of alpha over a sign-out', async () => {
  localStorage.setItem('token', issueToken('alpha'));
  localStorage.setItem('resume-feedback-language', 'en');
  localStorage.setItem('pinned-resumes:alpha-id', '["alpha-resume"]');
  openApp('/my-resumes');
  await screen.findAllByText('Pinned');
  await signOut();
  await signIn('alpha');
  await screen.findAllByText('Pinned');
  expect(localStorage.getItem('resume-feedback-language')).toBe('en');
});
