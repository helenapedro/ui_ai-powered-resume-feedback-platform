import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, enterText, goTo, interviewOf, openApp, reloadInNewMemory, user } from './appDriver';

const START = 'POST /career-profile/sessions';
const EDUCATION = '/career-profile/interview?mode=guided&topic=education';
const SKILLS = '/career-profile/interview?mode=guided&topic=skills';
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

const topics = () => within(screen.getByRole('group', { name: 'What would you like to talk about?' }));
const topicButton = (name: string) => topics().getByRole('button', { name }) as HTMLButtonElement;
const chosen = () =>
  topics()
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent);
const answerField = async () =>
  (await screen.findByPlaceholderText(/^(Write your answer|Describe your work)/)) as HTMLTextAreaElement;
const startedTopics = () => api.callsTo(START).map((call) => call.body.topic);
const turnsOf = (session: string) => api.callsTo(`POST /career-profile/sessions/${session}/messages`);
const confirmations = () => api.calls.filter((call) => call.route.endsWith('/confirmations'));
const answer = async (text: string) => {
  await waitFor(async () => expect((await answerField()).disabled).toBe(false));
  await enterText(await answerField(), text);
  await clickButton('Send');
};
/** Goes to a review with these facts. */
const review = async (path: string, facts: Record<string, string>) => {
  Object.assign(api.topicFacts, facts);
  api.turnOutcomes.push('proposal');
  openApp(path);
  await answer('my answer');
  await screen.findByText('Review this proposal');
};

it('starts only an interview on the topic in the address', async () => {
  openApp(EDUCATION);
  await screen.findByText('Which qualification or degree would you like to add?');
  expect(startedTopics()).toEqual(['EDUCATION']);
  expect(chosen()).toEqual(['Education']);
  expect(
    within(screen.getByRole('list', { name: 'What we know so far' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['Qualification(still to ask)', 'Institution(still to ask)', 'When(still to ask)']);
});

it('starts a job interview without naming a topic, as before', async () => {
  openApp('/career-profile/interview?mode=guided');
  await screen.findByText('question for alpha');
  expect(startedTopics()).toEqual([undefined]);
  expect(chosen()).toEqual(['Work experience']);
});

it('takes the topic of a linked interview from the interview', async () => {
  openApp(SKILLS);
  await screen.findByText(/Which skills would you like to add/);
  await reloadInNewMemory('/career-profile/interview?sessionId=alpha-session-2');
  await screen.findByText(/Which skills would you like to add/);
  expect(chosen()).toEqual(['Skills']);
  expect(api.callsTo(START)).toHaveLength(1);
});

it('keeps each unsent answer with its own interview', async () => {
  openApp(interviewOf('alpha'));
  await screen.findByText('question for alpha');
  await enterText(await answerField(), 'about my job');
  await user.click(topicButton('Languages'));
  await screen.findByText(/Which languages do you speak/);
  expect(window.location.search).toBe('?mode=guided&topic=languages');
  expect((await answerField()).value).toBe('');
  await answer('Portuguese, native');
  await screen.findByText('reply for alpha');
  expect(turnsOf('alpha-session')).toHaveLength(0);
  expect(turnsOf('alpha-session-2')[0].body.message).toBe('Portuguese, native');

  await user.click(topicButton('Work experience'));
  await screen.findByText('question for alpha');
  await waitFor(async () => expect((await answerField()).value).toBe('about my job'));
  goTo('/career-profile/interview?mode=guided&topic=languages');
  await screen.findByText('Portuguese, native');
  expect((await answerField()).value).toBe('');
});

it('retries with the same key after a visit to another topic', async () => {
  api.turnOutcomes.push('agentDown');
  openApp(SKILLS);
  await answer('First aid');
  await screen.findByText('The career agent is unavailable');
  await user.click(topicButton('Professional Training'));
  await screen.findByText(/Which course, training or certificate/);
  await user.click(topicButton('Skills'));
  await waitFor(async () => expect((await answerField()).value).toBe('First aid'));
  await clickButton('Send');
  await screen.findByText('reply for alpha');
  const keys = turnsOf('alpha-session-2').map((call) => call.body.idempotencyKey);
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

it('does not switch topic while an answer is on its way', async () => {
  openApp(SKILLS);
  await screen.findByText(/Which skills/);
  const release = api.hold('POST /career-profile/sessions/alpha-session-2/messages');
  await answer('First aid');
  await waitFor(() => expect(topicButton('Education').disabled).toBe(true));
  release();
  await screen.findByText('reply for alpha');
  await waitFor(() => expect(topicButton('Education').disabled).toBe(false));
});

it('reviews one qualification and never shows the dash for what is missing', async () => {
  await review(EDUCATION, {
    title: 'Nursing degree',
    institution: '-',
    period: '2021',
    entry: 'Nursing degree, 2021',
  });
  const terms = screen.getAllByRole('definition').map((one) => one.textContent);
  expect(terms).toEqual(['Nursing degree', 'none given', '2021']);
  expect(screen.getByTestId('preview-pending').textContent).toBe(
    'Not confirmed yetNursing degree, 2021',
  );

  await clickButton('Edit');
  const field = screen.getByLabelText('Education') as HTMLInputElement;
  expect(field.tagName).toBe('INPUT');
  expect(field.value).toBe('Nursing degree, 2021');
  await user.clear(field);
  expect((screen.getByRole('button', { name: 'Save changes' }) as HTMLButtonElement).disabled).toBe(true);
  await enterText(field, 'BSc Nursing, 2021');
  await clickButton('Save changes');
  await screen.findByText('This interview is complete.');
  expect(confirmations()[0].body).toMatchObject({
    decision: 'EDIT',
    editedFacts: { entry: 'BSc Nursing, 2021' },
  });
  expect(screen.queryByText(/nothing was added/)).toBeNull();

  await clickButton('Add another qualification');
  await waitFor(() => expect(startedTopics()).toEqual(['EDUCATION', 'EDUCATION']));
  // The same conversation goes on.
  expect(await screen.findAllByText('Which qualification or degree would you like to add?')).toHaveLength(2);
  expect(screen.getByText('my answer')).toBeTruthy();
});

it('previews what is collected so far without the dash', async () => {
  Object.assign(api.topicFacts, { title: 'First aid course', institution: '-' });
  openApp('/career-profile/interview?mode=guided&topic=training');
  await answer('a first aid course I taught myself');
  await waitFor(() =>
    expect(screen.getByTestId('preview-pending').textContent).toBe('Not confirmed yetFirst aid course'),
  );
  expect(screen.getByText('(none given)')).toBeTruthy();
});

it('edits skills one per line and saves clean lines', async () => {
  await review(SKILLS, { entry: 'First aid\nExcel' });
  await clickButton('Edit');
  const field = screen.getByLabelText('Skills') as HTMLTextAreaElement;
  expect(field.value).toBe('First aid\nExcel');
  await enterText(field, '\n\n- Triage\n-\n');
  await clickButton('Save changes');
  await screen.findByText('This interview is complete.');
  expect(confirmations()[0].body.editedFacts).toEqual({ entry: 'First aid\nExcel\nTriage' });
});

it('says so when everything was already on the profile', async () => {
  api.addProfileItem('alpha', 'SKILL', 'entry', 'First aid');
  await review(SKILLS, { entry: 'First aid' });
  await clickButton('Accept');
  await screen.findByText(/already on your profile, so nothing was added/);
});

it('lets someone with nothing to add leave, and keeps the other interviews', async () => {
  openApp(SKILLS);
  await screen.findByText(/Which skills/);
  await clickButton('I have nothing to add here');
  await screen.findByText('This interview was cancelled.');
  expect(api.callsTo('POST /career-profile/sessions/alpha-session-2/cancel')).toHaveLength(1);
  await user.click(topicButton('Work experience'));
  await screen.findByText('question for alpha');
  expect((await answerField()).disabled).toBe(false);
});

it('asks before it discards an answer', async () => {
  openApp(SKILLS);
  await screen.findByText(/Which skills/);
  await enterText(await answerField(), 'half an answer');
  await clickButton('I have nothing to add here');
  await screen.findByText('Cancel this interview?');
  expect(api.calls.filter((call) => call.route.endsWith('/cancel'))).toHaveLength(0);
});

it('does not pass a job interview off as another topic on an older server', async () => {
  api.forgetTopics();
  openApp(EDUCATION);
  await screen.findByText('This topic is not available yet');
  expect(screen.queryByText('question for alpha')).toBeNull();
  await user.click(topicButton('Work experience'));
  await screen.findByText('question for alpha');
  await answer('I worked at Contoso');
  await screen.findByText('reply for alpha');
});

it('links each profile section to its interview, in Portuguese too', async () => {
  localStorage.setItem('resume-feedback-language', 'pt');
  openApp('/career-profile');
  await user.click(await screen.findByRole('link', { name: 'Acrescentar por entrevista: Línguas' }));
  await screen.findByText('Que línguas fala, e qual é o seu nível em cada uma?');
  expect(screen.getByRole('button', { name: 'Não tenho nada a acrescentar aqui' })).toBeTruthy();
  expect(startedTopics()).toEqual(['LANGUAGE']);
});

it.each([
  ['en', 'You', 'Send', 'maria silva', 'M'],
  ['en', 'You', 'Send', null, 'Y'],
  ['pt', 'Você', 'Enviar', null, 'V'],
])('shows the right letter beside an answer (%s, %s)', async (language, label, send, name, letter) => {
  localStorage.setItem('resume-feedback-language', language as string);
  api.fullNames.alpha = name;
  openApp(SKILLS);
  const field = await screen.findByPlaceholderText(language === 'pt' ? 'Escreva a sua resposta...' : 'Write your answer...');
  await waitFor(() => expect((field as HTMLTextAreaElement).disabled).toBe(false));
  await enterText(field, 'my answer');
  await clickButton(send as string);
  const row = (await screen.findByText(label as string, { selector: 'span' })).closest('.flex-row-reverse');
  await waitFor(() => expect(row?.firstElementChild?.textContent).toBe(letter));
});
