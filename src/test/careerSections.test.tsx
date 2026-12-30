import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, enterText, goTo, openApp, signIn, signOut, user, visibleText } from './appDriver';

let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  localStorage.setItem('token', issueToken('alpha'));
  api.addProfileItem('alpha', 'EDUCATION', 'entry', 'BSc Computing, 2020', 'p-education');
  api.addProfileItem('alpha', 'SKILL', 'entry', 'SQL', 'p-sql');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const field = async (name: string) =>
  (await screen.findByRole('textbox', { name })) as HTMLInputElement;

it('shows section entries as sections, not as untitled jobs', async () => {
  for (const [key, value] of [['employer', 'Acme'], ['job_title', 'Engineer']]) {
    api.addProfileItem('alpha', 'WORK_EXPERIENCE', key, value, 'p-job');
  }
  openApp('/career-profile');
  await screen.findByText('Acme');
  expect(screen.getByText('SQL')).toBeTruthy();
  expect(screen.getByText('BSc Computing, 2020')).toBeTruthy();
  expect(screen.queryByText('Untitled experience')).toBeNull();
});

it('lists the tasks of a job the same way with and without typed bullets', async () => {
  for (const [id, tasks] of [['p-interview', '- Sold bread\n- Ran the till'], ['p-quick', 'Cut hair\nTook bookings']]) {
    api.addProfileItem('alpha', 'WORK_EXPERIENCE', 'employer', `Acme ${id}`, id);
    api.addProfileItem('alpha', 'WORK_EXPERIENCE', 'responsibilities', tasks, id);
  }
  openApp('/career-profile');
  await screen.findByText('Acme p-quick');
  for (const task of ['Sold bread', 'Ran the till', 'Cut hair', 'Took bookings']) {
    expect(screen.getByText(task).tagName).toBe('LI');
  }
});

it('adds an entry, also when there is no work experience', async () => {
  openApp('/career-profile');
  await enterText(await field('New entry: Languages'), '  Portuguese, native ');
  await clickButton('Add to Languages');
  await screen.findByText('Portuguese, native');
  expect(screen.getByText('No confirmed experience yet')).toBeTruthy();
  expect(api.callsTo('POST /career-profile/sections').map((call) => call.body)).toEqual([
    { section: 'languages', entry: 'Portuguese, native' },
  ]);
  expect((await field('New entry: Languages')).value).toBe('');
});

it('says so when the entry is already there', async () => {
  openApp('/career-profile');
  await enterText(await field('New entry: Skills'), 'sql');
  await clickButton('Add to Skills');
  await screen.findAllByText('This entry is already in your profile');
  expect(screen.getAllByText('SQL')).toHaveLength(1);
});

it('edits one entry', async () => {
  openApp('/career-profile');
  await clickButton('Edit: SQL');
  const input = await field('Edit: SQL');
  await user.clear(input);
  await enterText(input, 'PostgreSQL');
  await user.keyboard('{Enter}');
  await screen.findByText('PostgreSQL');
  expect(api.callsTo('PATCH /career-profile/sections/p-sql')[0].body).toEqual({
    entry: 'PostgreSQL',
  });
  expect(screen.getByText('BSc Computing, 2020')).toBeTruthy();
});

it('deletes an entry only after confirmation', async () => {
  openApp('/career-profile');
  const route = 'DELETE /career-profile/sections/p-sql';
  await clickButton('Delete: SQL');
  await user.click(within(await screen.findByRole('alertdialog')).getByText('Cancel'));
  expect(api.callsTo(route)).toHaveLength(0);

  await clickButton('Delete: SQL');
  await user.click(within(await screen.findByRole('alertdialog')).getByText('Delete'));
  await waitFor(() => expect(screen.queryByText('SQL')).toBeNull());
  expect(api.callsTo(route)).toHaveLength(1);
  expect(screen.getByText('BSc Computing, 2020')).toBeTruthy();
});

it('keeps the text when saving fails', async () => {
  api.forbid('POST /career-profile/sections');
  api.forbid('PATCH /career-profile/sections/p-sql');
  openApp('/career-profile');
  await enterText(await field('New entry: Skills'), 'Docker');
  await clickButton('Add to Skills');
  await screen.findAllByText('Unable to add entry');
  expect((await field('New entry: Skills')).value).toBe('Docker');

  await clickButton('Edit: SQL');
  await enterText(await field('Edit: SQL'), ' and dbt');
  await clickButton('Save');
  await screen.findAllByText('Unable to save changes');
  expect((await field('Edit: SQL')).value).toBe('SQL and dbt');
});

it('keeps the page and what was typed when a refresh fails', async () => {
  openApp('/career-profile');
  await enterText(await field('New entry: Languages'), 'unsent text');
  api.forbid('GET /career-profile');
  await enterText(await field('New entry: Skills'), 'Docker');
  await clickButton('Add to Skills');
  await screen.findAllByText('Unable to load career profile');
  expect((await field('New entry: Languages')).value).toBe('unsent text');
});

it('shows nothing of one account to the next', async () => {
  openApp('/career-profile');
  await enterText(await field('New entry: Skills'), 'alpha secret');
  await signOut();
  await signIn('beta');
  goTo('/career-profile');
  expect((await field('New entry: Skills')).value).toBe('');
  expect(visibleText()).not.toMatch(/alpha secret|SQL|BSc Computing/);
});
