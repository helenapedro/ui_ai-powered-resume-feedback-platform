import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, enterText, goTo, openApp, signIn, signOut, user, visibleText } from './appDriver';

const SAVE = 'PUT /career-profile/summary';
let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  localStorage.setItem('token', issueToken('alpha'));
  api.addProfileItem('alpha', 'SKILL', 'entry', 'SQL', 'p-sql');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const field = async (name = 'Professional Summary') =>
  (await screen.findByRole('textbox', { name })) as HTMLTextAreaElement;

const write = async (text: string) => {
  await clickButton('Write summary');
  await enterText(await field(), text);
  await clickButton('Save');
  await screen.findByText(text);
};

it('writes, edits and clears the summary', async () => {
  openApp('/career-profile');
  await write('Nurse and team lead.');

  await clickButton('Edit summary');
  await enterText(await field(), ' Ten years.');
  await clickButton('Save');
  await screen.findByText('Nurse and team lead. Ten years.');

  await clickButton('Edit summary');
  await user.clear(await field());
  await clickButton('Save');
  await screen.findByRole('button', { name: 'Write summary' });
  expect(visibleText()).not.toContain('Nurse');
  expect(api.callsTo(SAVE).map((call) => call.body)).toEqual([
    { summary: 'Nurse and team lead.' },
    { summary: 'Nurse and team lead. Ten years.' },
    { summary: null },
  ]);
});

it('saves nothing when cancelled or unchanged', async () => {
  openApp('/career-profile');
  await write('Chef.');
  await clickButton('Edit summary');
  await enterText(await field(), ' Oops');
  await clickButton('Cancel');
  await screen.findByText('Chef.');
  await clickButton('Edit summary');
  expect((await field()).value).toBe('Chef.');
  await clickButton('Save');
  await screen.findByRole('button', { name: 'Edit summary' });
  expect(api.callsTo(SAVE)).toHaveLength(1);
});

it('keeps the text when saving fails', async () => {
  api.forbid(SAVE);
  openApp('/career-profile');
  await clickButton('Write summary');
  await enterText(await field(), 'Chef.');
  await clickButton('Save');
  await screen.findAllByText('Unable to save changes');
  expect((await field()).value).toBe('Chef.');
  expect((await field()).maxLength).toBe(2000);
});

it('shows the summary in the resume preview and marks an older PDF as outdated', async () => {
  openApp('/career-profile/resumes');
  await clickButton('Create PDF');
  await screen.findByText('Your PDF is ready');
  goTo('/career-profile');
  await write('Welder with a safety focus.');
  goTo('/career-profile/resumes');
  await screen.findByText('Your profile has changed');
  const preview = within(screen.getByRole('region', { name: 'Resume preview' }));
  expect(preview.getByText('Welder with a safety focus.')).toBeTruthy();
});

it('is in Portuguese and does not leak to the next account', async () => {
  openApp('/career-profile');
  await write('alpha secret');
  await signOut();
  await signIn('beta');
  goTo('/career-profile');
  await screen.findByRole('button', { name: 'Write summary' });
  expect(visibleText()).not.toContain('alpha secret');
  await clickButton('Language');
  await clickButton('Escrever resumo');
  await field('Resumo Profissional');
  await waitFor(() => expect(visibleText()).toContain('0 de 2000 caracteres'));
});
