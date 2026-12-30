import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import {
  clickButton,
  composer,
  deliverStorageEvent,
  enterText,
  goTo,
  interviewOf,
  openApp,
  openOtherTab,
  user,
  visibleText,
} from './appDriver';

/** This tab shows alpha; `otherTab` signs beta or alpha in and out. */

const INTERVIEW = interviewOf('alpha');
let api: ReturnType<typeof installFakeApi>;
let otherTab: Awaited<ReturnType<typeof openOtherTab>>;

async function openAsAlpha(path: string) {
  localStorage.setItem('token', issueToken('alpha'));
  openApp(path);
  otherTab = await openOtherTab();
}

/** An expired session, unlike a sign-out, only removes the token. */
const expireElsewhere = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('session-user');
  deliverStorageEvent();
};

const betaCalls = () => api.calls.filter((call) => call.account === 'beta');

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('never acts as beta while this tab still shows alpha', async () => {
  await openAsAlpha(INTERVIEW);
  await screen.findByText('question for alpha');
  await otherTab.signIn('beta');
  await enterText(await composer(), 'typed by alpha');
  await clickButton('Send');
  const route = 'POST /career-profile/sessions/alpha-session/messages';
  await waitFor(() => expect(api.callsTo(route)).toHaveLength(1));
  expect(api.callsTo(route)[0].account).toBe('alpha');
});

it('follows beta to the start page, without the data or address of alpha', async () => {
  await openAsAlpha('/resume/alpha-resume');
  await screen.findAllByText('alpha resume');
  await otherTab.signIn('beta');
  deliverStorageEvent();
  await screen.findByText('beta resume');
  expect(window.location.pathname).toBe('/my-resumes');
  expect(visibleText()).not.toMatch(/alpha/i);
  expect(betaCalls().filter((call) => call.route.includes('alpha'))).toEqual([]);
  // The next page change must not be sent back to the start page.
  await user.click(screen.getAllByRole('link', { name: 'Career Profile', hidden: true })[0]);
  await waitFor(() => expect(window.location.pathname).toBe('/career-profile'));
});

it('does not carry an interview or its draft over to beta', async () => {
  await openAsAlpha(INTERVIEW);
  await screen.findByText('question for alpha');
  await enterText(await composer(), 'typed by alpha');
  await otherTab.signIn('beta');
  deliverStorageEvent();
  await screen.findByText('beta resume');
  // Following another tab must not start an interview for beta.
  expect(api.callsTo('POST /career-profile/sessions')).toEqual([]);
  expect(visibleText()).not.toMatch(/alpha/i);
});

it('catches up on focus if the storage event was missed', async () => {
  await openAsAlpha('/my-resumes');
  await screen.findByText('alpha resume');
  await otherTab.signIn('beta');
  window.dispatchEvent(new Event('focus'));
  await screen.findByText('beta resume');
  expect(visibleText()).not.toMatch(/alpha/i);
});

it('signs out and forgets the draft when alpha signs out elsewhere', async () => {
  await openAsAlpha(INTERVIEW);
  await enterText(await composer(), 'typed by alpha');
  otherTab.signOut();
  deliverStorageEvent();
  await screen.findByText('Enter your workspace');
  expect(JSON.stringify({ ...sessionStorage })).not.toContain('typed by alpha');
});

it('keeps the draft when the session expires and alpha returns elsewhere', async () => {
  await openAsAlpha(INTERVIEW);
  await enterText(await composer(), 'typed by alpha');
  expireElsewhere();
  await screen.findByText('Enter your workspace');
  await otherTab.signIn('alpha');
  deliverStorageEvent();
  goTo(INTERVIEW);
  expect((await composer()).value).toBe('typed by alpha');
});

it('does not disturb alpha while someone fails to sign in elsewhere', async () => {
  await openAsAlpha(INTERVIEW);
  await enterText(await composer(), 'typed by alpha');
  await expect(otherTab.signIn('nobody')).rejects.toThrow();
  deliverStorageEvent();
  await clickButton('Send');
  await waitFor(() =>
    expect(api.callsTo('POST /career-profile/sessions/alpha-session/messages')).toHaveLength(1),
  );
  expect(window.location.pathname).toBe('/career-profile/interview');
});

it('does not sign beta out elsewhere when the old token of alpha is refused', async () => {
  await openAsAlpha(INTERVIEW);
  await screen.findByText('question for alpha');
  api.refuse(localStorage.getItem('token')!);
  await otherTab.signIn('beta');
  const betaToken = localStorage.getItem('token');
  await enterText(await composer(), 'typed by alpha');
  await clickButton('Send');
  await screen.findByText('Enter your workspace');
  expect(localStorage.getItem('token')).toBe(betaToken);
});

it('keeps beta signed in here when a late refusal of alpha arrives', async () => {
  await openAsAlpha(INTERVIEW);
  await screen.findByText('question for alpha');
  const route = 'POST /career-profile/sessions/alpha-session/messages';
  const release = api.hold(route);
  api.refuse(localStorage.getItem('token')!);
  await enterText(await composer(), 'typed by alpha');
  await clickButton('Send');
  await otherTab.signIn('beta');
  deliverStorageEvent();
  await screen.findByText('beta resume');
  release();
  await waitFor(() => expect(api.answered).toContain(route));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(screen.getByText('beta resume')).toBeTruthy();
});

it('does not finish an upload of alpha as beta', async () => {
  await openAsAlpha('/upload?resumeId=alpha-resume&targetOpportunityId=job');
  const route = 'POST /resumes/alpha-resume/versions';
  const release = api.hold(route);
  await screen.findByText('Upload targeted version');
  await user.upload(
    document.querySelector<HTMLInputElement>('input[type=file]')!,
    new File(['pdf'], 'alpha.pdf', { type: 'application/pdf' }),
  );
  await user.click(document.querySelector('button[type=submit]')!);
  await waitFor(() => expect(api.callsTo(route)).toHaveLength(1));
  await otherTab.signIn('beta');
  deliverStorageEvent();
  await screen.findByText('beta resume');
  release();
  await waitFor(() => expect(api.answered).toContain(route));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(betaCalls().filter((call) => call.route.includes('alpha'))).toEqual([]);
  expect(window.location.pathname).toBe('/my-resumes');
});

it('keeps a public share page open, without the comment alpha was typing', async () => {
  await openAsAlpha('/share/link');
  const comment = 'Add a review comment for this version';
  await enterText(await screen.findByPlaceholderText(comment), 'typed by alpha');
  await otherTab.signIn('beta');
  deliverStorageEvent();
  await waitFor(() => expect(visibleText()).not.toContain('typed by alpha'));
  await screen.findByPlaceholderText(comment);
  expect(window.location.pathname).toBe('/share/link');
  otherTab.signOut();
  deliverStorageEvent();
  await screen.findByText('Sign in to view and add comments.');
  expect(window.location.pathname).toBe('/share/link');
  // Never reloaded: the page itself does not depend on who is signed in.
  expect(api.callsTo('GET /share/link')).toHaveLength(1);
});

it('leaves a signed-out visitor on the share page when someone signs in elsewhere', async () => {
  openApp('/share/link');
  otherTab = await openOtherTab();
  await screen.findByText('Sign in to view and add comments.');
  await otherTab.signIn('beta');
  deliverStorageEvent();
  await screen.findByPlaceholderText('Add a review comment for this version');
  expect(window.location.pathname).toBe('/share/link');
  expect(api.callsTo('GET /share/link')).toHaveLength(1);
});

it('shows beta, not the profile of alpha, on an open sign-in page', async () => {
  await openAsAlpha('/auth');
  await screen.findByText('alpha person');
  await otherTab.signIn('beta');
  deliverStorageEvent();
  await screen.findByText('beta person');
  expect(visibleText()).not.toMatch(/alpha/i);
  expect(window.location.pathname).toBe('/auth');
});
