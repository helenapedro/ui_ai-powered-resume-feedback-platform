import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, composer, enterText, openApp, user } from './appDriver';

/** A 403 means "not allowed", not "signed out". Only a 401 ends a session. */

const RESUME = '/resume/alpha-resume';
let api: ReturnType<typeof installFakeApi>;
let token: string;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  token = issueToken('alpha');
  localStorage.setItem('token', token);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const expectStillSignedIn = (path: string) => {
  expect(localStorage.getItem('token')).toBe(token);
  expect(window.location.pathname).toBe(path);
};

it('goes to the list, still signed in, from the address of another resume', async () => {
  openApp('/resume/beta-resume');
  await screen.findByText('alpha resume');
  expect(screen.getAllByText('FORBIDDEN from fake API').length).toBeGreaterThan(0);
  expectStillSignedIn('/my-resumes');
  // Asking again cannot change the answer.
  expect(api.callsTo('GET /resumes/beta-resume').length).toBeLessThanOrEqual(2);
});

it('says so when a resume may not be deleted', async () => {
  api.forbid('DELETE /resumes/alpha-resume');
  openApp(RESUME);
  await clickButton('Delete');
  await screen.findByText('Delete resume?');
  const buttons = screen.getAllByRole('button', { name: 'Delete' });
  await user.click(buttons[buttons.length - 1]);
  await screen.findAllByText('Refused: DELETE /resumes/alpha-resume');
  expectStillSignedIn(RESUME);
});

it('keeps the text of a comment that was refused', async () => {
  api.forbid('POST /resumes/alpha-resume/versions/v1/comments');
  openApp(RESUME);
  await user.click(await screen.findByRole('tab', { name: 'Comments', hidden: true }));
  const field = (await screen.findByPlaceholderText(
    'Add a review comment for this version',
  )) as HTMLTextAreaElement;
  await enterText(field, 'my comment');
  await clickButton('Add Comment');
  await screen.findAllByText('Refused: POST /resumes/alpha-resume/versions/v1/comments');
  expect(field.value).toBe('my comment');
  expectStillSignedIn(RESUME);
});

it('keeps a shared-page comment that was refused', async () => {
  api.forbid('POST /share/link/comments');
  openApp('/share/link');
  const field = (await screen.findByPlaceholderText(
    'Add a review comment for this version',
  )) as HTMLTextAreaElement;
  await enterText(field, 'my comment');
  await clickButton('Add Comment');
  await screen.findAllByText('Refused: POST /share/link/comments');
  expect(field.value).toBe('my comment');
  expectStillSignedIn('/share/link');
});

it('keeps the share form open when a link may not be created', async () => {
  api.forbid('POST /resumes/alpha-resume/share-links');
  openApp(RESUME);
  await clickButton(/share/i);
  await clickButton('Create Link');
  await screen.findAllByText('Refused: POST /resumes/alpha-resume/share-links');
  expect(screen.getByRole('dialog', { name: 'Create Share Link' })).toBeTruthy();
  expectStillSignedIn(RESUME);
});

it('still signs out when the token itself is refused', async () => {
  api.refuse(token);
  openApp('/my-resumes');
  await waitFor(() => expect(window.location.pathname).toBe('/auth'));
  expect(localStorage.getItem('token')).toBeNull();
});

it('starts a new interview once, also under the double mount of StrictMode', async () => {
  openApp('/career-profile/interview?mode=guided');
  await screen.findByText('question for alpha');
  expect((await composer()).disabled).toBe(false);
  expect(api.callsTo('POST /career-profile/sessions')).toHaveLength(1);
});
