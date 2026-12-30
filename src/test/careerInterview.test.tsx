import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, composer, enterText, interviewOf, openApp, user } from './appDriver';

const ANSWER = 'I worked at Contoso';
const TURN = 'POST /career-profile/sessions/alpha-session/messages';
const SPEECH = 'POST /career-profile/sessions/alpha-session/audio/synthesize';
let api: ReturnType<typeof installFakeApi>;
let spoken: string[];
let speechTypes: string[];

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  localStorage.setItem('token', issueToken('alpha'));
  spoken = [];
  speechTypes = [];
  vi.stubGlobal(
    'Audio',
    class {
      src = '';
      play() {
        if (this.src.startsWith('blob:')) spoken.push(this.src);
        return Promise.resolve();
      }
      pause() {}
    },
  );
  URL.createObjectURL = (blob) => {
    speechTypes.push((blob as Blob).type);
    return `blob:speech-${speechTypes.length}`;
  };
  URL.revokeObjectURL = () => undefined;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function send(text: string) {
  await waitFor(async () => expect((await composer()).disabled).toBe(false));
  await enterText(await composer(), text);
  await clickButton('Send');
}
const keys = () => api.callsTo(TURN).map((call) => call.body.idempotencyKey);
const preview = () => within(screen.getByRole('region', { name: 'Resume preview', hidden: true }));

it('sends an answer once and clears it', async () => {
  openApp(interviewOf('alpha'));
  await send(ANSWER);
  await screen.findByText('reply for alpha');
  expect(screen.getAllByText(ANSWER)).toHaveLength(1);
  await waitFor(async () => expect((await composer()).value).toBe(''));
  expect(api.callsTo(TURN)).toHaveLength(1);
});

it('keeps a failed answer and sends it again with the same key', async () => {
  api.turnOutcomes.push('agentDown');
  openApp(interviewOf('alpha'));
  await send(ANSWER);
  await screen.findByText('The career agent is unavailable');
  expect((await composer()).value).toBe(ANSWER);
  await clickButton('Retry');
  await screen.findByText('reply for alpha');
  expect(keys()).toHaveLength(2);
  expect(keys()[1]).toBe(keys()[0]);
  expect((await composer()).value).toBe('');
});

it('retries with the text as it is now, and a new key when it changed', async () => {
  api.turnOutcomes.push('agentDown');
  openApp(interviewOf('alpha'));
  await send(ANSWER);
  await screen.findByText('The career agent is unavailable');
  await enterText(await composer(), ' in Porto');
  await clickButton('Retry');
  await screen.findByText('reply for alpha');
  expect(api.callsTo(TURN)[1].body.message).toBe(`${ANSWER} in Porto`);
  expect(keys()[1]).not.toBe(keys()[0]);
});

it('does not offer an answer again when the server saved it', async () => {
  api.turnOutcomes.push('lostResponse');
  openApp(interviewOf('alpha'));
  await send(ANSWER);
  await screen.findByText('reply for alpha');
  await waitFor(async () => expect((await composer()).disabled).toBe(false));
  expect((await composer()).value).toBe('');
  expect(screen.getAllByText(ANSWER)).toHaveLength(1);
  expect(screen.queryByText('Something went wrong')).toBeNull();
});

it('speaks a message only when asked, and fetches it once', async () => {
  openApp(interviewOf('alpha'));
  await send(ANSWER);
  await screen.findByText('reply for alpha');
  expect(api.callsTo(SPEECH)).toHaveLength(0);

  await clickButton('Listen');
  await waitFor(() => expect(spoken).toHaveLength(1));
  expect(api.callsTo(SPEECH)[0].body).toEqual({ text: 'question for alpha' });
  // The bytes are WAV, whatever the server calls them.
  expect(speechTypes).toEqual(['audio/wav']);

  await clickButton('Stop');
  await clickButton('Listen');
  await waitFor(() => expect(spoken).toHaveLength(2));
  expect(api.callsTo(SPEECH)).toHaveLength(1);
});

it('says so when a message cannot be played', async () => {
  api.forbid(SPEECH);
  openApp(interviewOf('alpha'));
  await clickButton('Listen');
  await screen.findAllByText('Unable to play this message');
  expect(screen.getAllByRole('button', { name: 'Listen', hidden: true })).toHaveLength(1);
});

it('shows a job dashed until it is confirmed, then goes on to the next one', async () => {
  api.turnOutcomes.push('proposal');
  openApp(interviewOf('alpha'));
  await screen.findByText('question for alpha');
  expect(screen.queryByTestId('preview-pending')).toBeNull();
  await send(ANSWER);
  await screen.findByText('Review this proposal');
  expect(screen.getByTestId('preview-pending').textContent).toContain('Engineer, Contoso');
  expect((await composer()).disabled).toBe(true);

  await clickButton('Accept');
  await screen.findByText('This interview is complete.');
  await waitFor(() => expect(preview().getAllByText('Engineer, Contoso')).toHaveLength(1));
  expect(screen.queryByTestId('preview-pending')).toBeNull();

  await clickButton('Add another experience');
  await screen.findByText(/Let us add another role/);
  // Same conversation, and a reload would not return to the finished session.
  expect(screen.getByText(ANSWER)).toBeTruthy();
  expect(window.location.search).toBe('?mode=guided');
  expect(api.callsTo('POST /career-profile/sessions')).toHaveLength(1);

  await send('Then at Fabrikam');
  await waitFor(() => expect(screen.getAllByText('reply for alpha')).toHaveLength(2));
  expect(api.callsTo('POST /career-profile/sessions/alpha-session-2/messages')).toHaveLength(1);
});

it('starts clean after a cancelled interview', async () => {
  openApp(interviewOf('alpha'));
  await screen.findByText('question for alpha');
  await clickButton('Cancel interview');
  await clickButton('Yes, cancel');
  await screen.findByText('This interview was cancelled.');
  await clickButton('Start a new interview');
  await screen.findByText(/most recent role/);
  expect(screen.queryByText('question for alpha')).toBeNull();
});

it('keeps an open proposal edit when switching to the preview and back', async () => {
  api.turnOutcomes.push('proposal');
  openApp(interviewOf('alpha'));
  await send(ANSWER);
  await screen.findByText('Review this proposal');
  await clickButton('Edit');
  await enterText(await screen.findByLabelText('Employer'), ' Ltd');
  await user.click(screen.getByRole('tab', { name: /Preview/ }));
  await user.click(screen.getByRole('tab', { name: 'Chat' }));
  expect((screen.getByLabelText('Employer') as HTMLInputElement).value).toBe('Contoso Ltd');
});
