import { cleanup, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, goTo, openApp, reloadInNewMemory, signIn, signOut, user } from './appDriver';

const PAGE = '/career-profile/resumes';
const CREATE = 'POST /career-profile/resume';
let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  localStorage.setItem('token', issueToken('alpha'));
  api.addProfileItem('alpha', 'WORK_EXPERIENCE', 'employer', 'Contoso', 'p-job');
  api.addProfileItem('alpha', 'SKILL', 'entry', 'SQL', 'p-sql');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('creates the PDF once and links to that version', async () => {
  api.generationSteps.push('PROCESSING');
  openApp('/career-profile');
  await user.click(await screen.findByRole('link', { name: 'Create your resume' }));
  await clickButton('Create PDF');
  const busy = await screen.findByRole('button', { name: 'Creating your PDF...' });
  expect((busy as HTMLButtonElement).disabled).toBe(true);
  await screen.findByText('Your PDF is ready');
  expect(screen.getByRole('link', { name: 'Open' }).getAttribute('href')).toBe(
    '/resume/alpha-resume?versionId=version-of-job-1',
  );
  expect(api.callsTo(CREATE).map((call) => call.body)).toEqual([{ language: 'en' }]);
});

it('uses the language of the page', async () => {
  localStorage.setItem('resume-feedback-language', 'pt');
  openApp(PAGE);
  await clickButton('Criar PDF');
  await screen.findByText('O teu PDF está pronto');
  expect(api.callsTo(CREATE)[0].body).toEqual({ language: 'pt' });
});

it('goes on following the same PDF after a reload', async () => {
  api.generationSteps.push('PROCESSING');
  openApp(PAGE);
  await clickButton('Create PDF');
  await screen.findByRole('button', { name: 'Creating your PDF...' });
  await reloadInNewMemory(PAGE);
  await screen.findByText('Your PDF is ready');
  expect(api.callsTo(CREATE)).toHaveLength(1);
});

it('says so when it fails, and can try again', async () => {
  api.generationSteps.push('FAILED');
  openApp(PAGE);
  await clickButton('Create PDF');
  await screen.findByText(/^The PDF could not be created/);
  await clickButton('Create PDF');
  await screen.findByText('Your PDF is ready');
  expect(screen.queryByText(/^The PDF could not be created/)).toBeNull();
});

it('points out that the profile changed since the last PDF', async () => {
  openApp(PAGE);
  await clickButton('Create PDF');
  await screen.findByText('Your PDF is ready');
  goTo('/career-profile');
  await clickButton('Delete: SQL');
  // Without hidden: the page behind the question has Delete buttons too.
  await user.click(await screen.findByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(screen.queryByText('SQL')).toBeNull());
  goTo(PAGE);
  await screen.findByText('Your profile has changed');
  await clickButton('Create a new version');
  await screen.findByText('Your PDF is ready');
});

it('forgets a PDF that was deleted', async () => {
  openApp(PAGE);
  await clickButton('Create PDF');
  await screen.findByText('Your PDF is ready');
  api.deleteGenerations();
  await reloadInNewMemory(PAGE);
  await screen.findByRole('button', { name: 'Create PDF' });
  await waitFor(() =>
    expect(Object.keys(localStorage).filter((key) => key.includes('generation'))).toEqual([]),
  );
});

it('does not show the PDF of one account to the next', async () => {
  api.addProfileItem('beta', 'SKILL', 'entry', 'Welding');
  openApp(PAGE);
  await clickButton('Create PDF');
  await screen.findByText('Your PDF is ready');
  await signOut();
  await signIn('beta');
  goTo(PAGE);
  await screen.findByText('Welding');
  await screen.findByRole('button', { name: 'Create PDF' });
  expect(screen.queryByText('Your PDF is ready')).toBeNull();
  const asked = api.calls.filter((call) => call.route.includes('/resume/generations/'));
  expect(asked.every((call) => call.account === 'alpha')).toBe(true);
});

it('offers ways to fill an empty profile instead', async () => {
  localStorage.setItem('token', issueToken('beta'));
  openApp(PAGE);
  await screen.findByText('Your career profile is still empty');
  expect(screen.queryByRole('button', { name: 'Create PDF' })).toBeNull();
});

it('explains a refusal to a read-only account', async () => {
  api.forbid(CREATE);
  openApp(PAGE);
  await clickButton('Create PDF');
  await screen.findByText(/^This account cannot create resumes/);
});
