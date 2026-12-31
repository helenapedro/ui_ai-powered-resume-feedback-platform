import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import {
  clickButton,
  enterText,
  goTo,
  openApp,
  reloadInNewMemory,
  signIn,
  signOut,
  user,
  visibleText,
} from './appDriver';

const PAGE = '/career-profile/interview';
const READ = 'POST /career-profile/import/text';
const TEXT = 'Engineer at Contoso since March 2022. SQL.';
let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  localStorage.setItem('token', issueToken('alpha'));
  api.textImport.experiences = [
    {
      employer: 'Contoso',
      job_title: 'Engineer',
      start_date: 'March 2022',
      end_date: 'Present',
      responsibilities: 'Built things',
    },
  ];
  api.textImport.sections = { education: [], training: [], languages: [], skills: ['SQL', 'Git'] };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const pasteField = () => screen.findByLabelText('Paste your career text here');
const input = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const confirmations = () => api.calls.filter((call) => call.route.endsWith('/confirmations'));
async function read(text = TEXT) {
  await enterText(await pasteField(), text);
  await clickButton('Read my text');
}

it('opens without starting an interview, and starts one only when chosen', async () => {
  openApp(PAGE);
  await pasteField();
  expect(api.callsTo('POST /career-profile/sessions')).toHaveLength(0);
  await clickButton(/^Guided interview/);
  await screen.findByText('question for alpha');
  expect(api.callsTo('POST /career-profile/sessions')).toHaveLength(1);
});

it('saves the reviewed jobs and sections with one confirmation', async () => {
  openApp(PAGE);
  await read();
  await screen.findByText('Review what we found');
  expect(api.callsTo(READ)[0].body).toMatchObject({ text: TEXT, language: 'en' });
  await enterText(input('Employer'), ' Ltd');
  await enterText(input('Skills (one per line)'), '\nDocker\n');
  expect(confirmations()).toHaveLength(0);

  await clickButton('Confirm and save');
  await screen.findByText('Saved to your profile');
  expect(confirmations()).toHaveLength(1);
  expect(confirmations()[0].body).toMatchObject({
    experiences: [{ employer: 'Contoso Ltd' }],
    sections: { skills: ['SQL', 'Git', 'Docker'], education: [] },
  });
  const preview = within(screen.getByRole('region', { name: 'Resume preview' }));
  await preview.findByText('Engineer, Contoso Ltd');

  // Nothing is left to confirm a second time.
  await reloadInNewMemory();
  expect(((await pasteField()) as HTMLTextAreaElement).value).toBe('');
});

it('asks for missing fields before sending, and never fills them in', async () => {
  api.textImport.experiences[0].end_date = null;
  openApp(PAGE);
  await read();
  await screen.findByText('Review what we found');
  expect(input('End date').value).toBe('');
  await clickButton('Confirm and save');
  await screen.findByText('Fill in this field.');
  expect(confirmations()).toHaveLength(0);
  await enterText(input('End date'), 'Present');
  await clickButton('Confirm and save');
  await screen.findByText('Saved to your profile');
});

it('shows a refused field next to it and keeps the review', async () => {
  api.textImport.confirmFieldErrors = {
    'experiences[0].start_date': 'start_date must be a month and year, for example Jan 2021',
    'sections.skills[1]': 'must be at most 1024 characters',
  };
  openApp(PAGE);
  await read();
  await screen.findByText('Review what we found');
  await enterText(input('Employer'), ' Ltd');
  await clickButton('Confirm and save');
  await screen.findByText('Use a month and year, such as March 2022.');
  expect(screen.getByText('This text is too long. The limit is 1024 characters.')).toBeTruthy();
  expect(input('Employer').value).toBe('Contoso Ltd');
});

it('reads a failed text again with the same key, and a changed one with a new key', async () => {
  api.textImport.outcomes.push('agentDown', 'agentDown');
  openApp(PAGE);
  await read();
  await screen.findByText(/^That did not work/);
  await clickButton('Read my text');
  await waitFor(() => expect(api.callsTo(READ)).toHaveLength(2));
  await screen.findByText(/^That did not work/);
  await read(' More.');
  await screen.findByText('Review what we found');
  const keys = api.callsTo(READ).map((call) => call.body.idempotencyKey);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});

it('waits for a text that is still being read', async () => {
  api.textImport.outcomes.push('inProgress');
  openApp(PAGE);
  await read();
  await screen.findByText(/^Still reading/);
  await screen.findByText('Review what we found');
  const keys = api.callsTo(READ).map((call) => call.body.idempotencyKey);
  expect(keys).toEqual([keys[0], keys[0]]);
});

it('does not save twice when the reply to the confirmation is lost', async () => {
  api.textImport.loseConfirmReply = true;
  openApp(PAGE);
  await read();
  await screen.findByText('Review what we found');
  await clickButton('Confirm and save');
  await screen.findByText(/^That did not work/);
  await clickButton('Confirm and save');
  await screen.findByText('Saved to your profile');
  const preview = within(screen.getByRole('region', { name: 'Resume preview' }));
  await waitFor(() => expect(preview.getAllByText('Engineer, Contoso')).toHaveLength(1));
});

it('keeps the edits after a reload and a look back at the text', async () => {
  openApp(PAGE);
  await read();
  await screen.findByText('Review what we found');
  await enterText(input('Employer'), ' Ltd');
  await reloadInNewMemory();
  await screen.findByText('Review what we found');
  expect(input('Employer').value).toBe('Contoso Ltd');
  await clickButton('Back to my text');
  await clickButton('Read my text');
  expect(input('Employer').value).toBe('Contoso Ltd');
  expect(api.callsTo(READ)).toHaveLength(1);
});

it('says so when nothing was found', async () => {
  api.textImport.experiences = [];
  api.textImport.sections.skills = [];
  openApp(PAGE);
  await read();
  await screen.findByText('We found no jobs or skills to add');
  expect(screen.getByRole('link', { name: 'Add skills myself' }).getAttribute('href')).toBe(
    '/career-profile',
  );
  await clickButton('Start interview');
  await screen.findByText('question for alpha');
});

it('offers the language of the text', async () => {
  api.textImport.language = 'pt';
  openApp(PAGE);
  await read();
  await clickButton('Switch');
  await screen.findByText('Reveja o que encontrámos');
  expect(screen.queryByText(/Mudar para/)).toBeNull();
});

it('shows and sends nothing of one account to the next', async () => {
  api.textImport.outcomes.push('inProgress');
  openApp(PAGE);
  await read();
  await screen.findByText(/^Still reading/);
  await signOut();
  await signIn('beta');
  goTo(PAGE);
  expect(((await pasteField()) as HTMLTextAreaElement).value).toBe('');
  expect(visibleText()).not.toContain('Contoso');
  await new Promise((resolve) => setTimeout(resolve, 2300));
  expect(api.callsTo(READ).map((call) => call.account)).toEqual(['alpha']);
  expect(Object.keys(sessionStorage).filter((key) => key.includes('quick'))).toEqual([]);
});

it('opens the interview directly for a job waiting for review', async () => {
  openApp(`${PAGE}?sessionId=alpha-session`);
  await screen.findByText('question for alpha');
  await user.click(screen.getByRole('button', { name: /^Quick Build/ }));
  await pasteField();
  expect(window.location.search).toBe('?mode=quick');
});
