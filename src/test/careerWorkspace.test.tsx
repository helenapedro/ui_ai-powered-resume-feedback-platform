import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, composer, enterText, interviewOf, openApp, user } from './appDriver';

let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  localStorage.setItem('token', issueToken('alpha'));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const addJob = () => {
  api.addProfileItem('alpha', 'WORK_EXPERIENCE', 'employer', 'City Hospital', 'p-job');
  api.addProfileItem('alpha', 'WORK_EXPERIENCE', 'job_title', 'Nurse', 'p-job');
};
const nav = async () => within(await screen.findByRole('navigation', { name: 'Career pages' }));
const preview = () => within(screen.getByRole('region', { name: 'Resume preview' }));
const dashed = () => screen.queryAllByTestId('preview-pending');
const filterButton = (name: RegExp) =>
  within(screen.getByRole('group', { name: 'Show one section' })).getByRole('button', { name });

it('links the three career pages and counts a job once', async () => {
  addJob();
  api.addProfileItem('alpha', 'SKILL', 'entry', 'First aid', 'p-skill');
  openApp('/career-profile');
  const profile = await (await nav()).findByRole('link', { name: /2 confirmed on your profile/ });
  expect(profile.getAttribute('aria-current')).toBe('page');

  await user.click((await nav()).getByRole('link', { name: 'Resumes' }));
  await screen.findByRole('button', { name: 'Create PDF' });
  await user.click((await nav()).getByRole('link', { name: 'Build profile' }));
  await screen.findByLabelText('Paste your career text here');
  expect(api.callsTo('POST /career-profile/sessions')).toHaveLength(0);
});

it('keeps the open interview when its own link is used', async () => {
  openApp(interviewOf('alpha'));
  await screen.findByText('question for alpha');
  await user.click((await nav()).getByRole('link', { name: 'Build profile' }));
  expect(window.location.search).toBe('?sessionId=alpha-session');
  expect(screen.getByText('question for alpha')).toBeTruthy();
});

it('shows one section at a time and keeps what was typed in the others', async () => {
  addJob();
  api.addProfileItem('alpha', 'SKILL', 'entry', 'First aid', 'p-skill');
  openApp('/career-profile');
  const language = (await screen.findByLabelText('New entry: Languages')) as HTMLInputElement;
  await enterText(language, 'unsent text');

  await user.click(filterButton(/^Skills \(1\)/));
  expect(filterButton(/^Skills/).getAttribute('aria-pressed')).toBe('true');
  expect(language.closest('.hidden')).toBeTruthy();
  expect(screen.getByText('City Hospital').closest('.hidden')).toBeTruthy();
  expect(screen.getByText('First aid').closest('.hidden')).toBeNull();

  await user.click(filterButton(/^All \(2\)/));
  expect(language.closest('.hidden')).toBeNull();
  expect(language.value).toBe('unsent text');
});

it('hides nothing once the last entry is deleted', async () => {
  api.addProfileItem('alpha', 'SKILL', 'entry', 'First aid', 'p-skill');
  openApp('/career-profile');
  await screen.findByText('First aid');
  await user.click(filterButton(/^Skills/));
  await clickButton('Delete: First aid');
  await user.click(within(await screen.findByRole('alertdialog')).getByText('Delete'));
  await waitFor(() => expect(screen.queryByText('First aid')).toBeNull());
  expect(screen.queryByRole('group', { name: 'Show one section' })).toBeNull();
  expect(screen.getByText('No confirmed experience yet').closest('.hidden')).toBeNull();
});

it('shows Quick Build findings dashed until they are confirmed', async () => {
  api.addProfileItem('alpha', 'SKILL', 'entry', 'First aid', 'p-skill');
  api.textImport.experiences = [
    {
      employer: 'City Hospital',
      job_title: 'Nurse',
      start_date: 'March 2022',
      end_date: 'Present',
      responsibilities: 'Cared for patients',
    },
  ];
  api.textImport.sections.skills = ['first aid', 'Triage'];
  openApp('/career-profile/interview');
  await enterText(await screen.findByLabelText('Paste your career text here'), 'my text');
  await clickButton('Read my text');
  await screen.findByText('3 to review');
  expect(dashed().map((block) => block.textContent)).toEqual([
    expect.stringContaining('Nurse, City Hospital'),
    // Already on the profile, so only the new one is pending.
    'Not confirmed yetTriage',
  ]);

  await enterText(screen.getByLabelText('Employer'), ' North');
  expect(preview().getByText('Nurse, City Hospital North')).toBeTruthy();

  await clickButton('Confirm and save');
  await screen.findByText('Saved to your profile');
  await preview().findByText('Triage');
  expect(dashed()).toHaveLength(0);
});

it('clears the pasted text and brings it back', async () => {
  openApp('/career-profile/interview');
  const field = (await screen.findByLabelText('Paste your career text here')) as HTMLTextAreaElement;
  expect((screen.getByRole('button', { name: 'Clear text' }) as HTMLButtonElement).disabled).toBe(true);
  await enterText(field, 'my text');
  await clickButton('Clear text');
  expect(field.value).toBe('');
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Undo clear' }));
  await clickButton('Undo clear');
  expect(field.value).toBe('my text');
  expect(screen.getByRole('button', { name: 'Clear text' })).toBeTruthy();
});

it('lists what the interview knows about the job, and leaves it to the proposal at the end', async () => {
  api.turnOutcomes.push('lostResponse', 'proposal');
  openApp(interviewOf('alpha'));
  const facts = () =>
    within(screen.getByRole('list', { name: 'What we know about this job' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent);
  await screen.findByRole('list', { name: 'What we know about this job' });
  expect(facts()[0]).toBe('Employer(still to ask)');
  for (const text of ['At Contoso', 'As an engineer']) {
    await waitFor(async () => expect((await composer()).disabled).toBe(false));
    await enterText(await composer(), text);
    await clickButton('Send');
    if (text === 'At Contoso') {
      await waitFor(() => expect(facts()[0]).toBe('Employer(collected)'));
      expect(facts()[1]).toBe('Job title(still to ask)');
    }
  }
  await screen.findByText('Review this proposal');
  expect(screen.queryByRole('list', { name: 'What we know about this job' })).toBeNull();
});

it('says what the PDF leaves out, and that work experience is optional', async () => {
  api.addProfileItem('alpha', 'EDUCATION', 'entry', 'Nursing degree, 2024', 'p-education');
  openApp('/career-profile/resumes');
  await screen.findByText(
    'Left out of the PDF because they are empty: Work experience, Professional Training, Languages, Skills.',
  );
  expect(screen.getByText('You can create a resume without work experience.')).toBeTruthy();
  expect((screen.getByRole('button', { name: 'Create PDF' }) as HTMLButtonElement).disabled).toBe(false);
});

it('shows the new parts in Portuguese', async () => {
  localStorage.setItem('resume-feedback-language', 'pt');
  api.addProfileItem('alpha', 'SKILL', 'entry', 'Primeiros socorros', 'p-skill');
  openApp('/career-profile');
  await screen.findByRole('button', { name: 'Todas (1)' });
  expect(screen.getByRole('link', { name: 'Criar perfil' })).toBeTruthy();
  expect(screen.getAllByText('Ainda não há nada aqui.')).toHaveLength(3);
});

it('tells the browser which language the page is in', async () => {
  localStorage.setItem('resume-feedback-language', 'pt');
  openApp('/career-profile');
  await waitFor(() => expect(document.documentElement.lang).toBe('pt-PT'));
  await user.click(screen.getAllByText('EN')[0]);
  await waitFor(() => expect(document.documentElement.lang).toBe('en'));
});
