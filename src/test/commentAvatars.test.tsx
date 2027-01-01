import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CommentList } from '@/components/CommentList';
import { AuthContext, type AuthContextType } from '@/contexts/auth-context';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { reviewerLabelFor } from '@/lib/comment-labels';
import { normalizeComment } from '@/services/comment-normalizer';
import { installFakeApi, issueToken } from './fakeApi';
import { openApp, reloadInNewMemory, user } from './appDriver';

let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const ADD_COMMENT = 'Add a review comment for this version';

/** The letter in the row of a name, or of the field for a new comment. */
const letterBeside = (element: HTMLElement) =>
  element.closest('.flex.gap-3')?.firstElementChild?.textContent;

function showComments(
  labels: (string | undefined)[],
  language = 'en',
  authorUserId: string | null = null,
  ownLabel?: string,
) {
  localStorage.setItem('resume-feedback-language', language);
  const comments = labels.map((authorLabel, index) =>
    normalizeComment({ id: `c${index}`, authorUserId, authorLabel, body: `comment ${index}` }),
  );
  return render(
    <LanguageProvider>
      <AuthContext.Provider value={{ user: ownLabel ? { id: 'me', email: 'me@example.com' } : null } as AuthContextType}>
        <CommentList
          comments={comments}
          isLoading={false}
          onAddComment={async () => undefined}
          ownLabel={ownLabel}
        />
      </AuthContext.Provider>
    </LanguageProvider>,
  );
}

it('shows the owner the letter of the label their comments get', async () => {
  localStorage.setItem('token', issueToken('alpha'));
  openApp('/resume/alpha-resume');
  await user.click(await screen.findByRole('tab', { name: 'Comments', hidden: true }));
  const field = await screen.findByPlaceholderText(ADD_COMMENT);
  await waitFor(() => expect(letterBeside(field)).toBe('O'));
});

it.each([
  ['their name', 'maria silva', 'M'],
  ['"Reviewer" without a name', null, 'R'],
  ['"Reviewer" when the name is blank', '  ', 'R'],
  ['"Reviewer" when the name is an email', 'zoe@example.com', 'R'],
  ['"Reviewer" when the name is a fixed label', ' owner ', 'R'],
  ['"Reviewer" when the name is a Portuguese label', 'Titular do CV', 'R'],
  ['their name when it only contains a label', 'Owner Silva', 'O'],
])('shows a visitor the letter of the label they will get: %s', async (_, fullName, letter) => {
  api.fullNames.alpha = fullName;
  localStorage.setItem('token', issueToken('alpha'));
  await reloadInNewMemory('/share/link');
  const field = await screen.findByPlaceholderText(ADD_COMMENT);
  await waitFor(() => expect(letterBeside(field)).toBe(letter));
  expect(document.body.textContent).not.toContain('@example.com');
});

it.each(['loading', 'refused'])('shows no letter while the name is %s', async (state) => {
  if (state === 'loading') api.hold('GET /users/me');
  else api.forbid('GET /users/me');
  localStorage.setItem('token', issueToken('alpha'));
  await reloadInNewMemory('/share/link');
  const field = await screen.findByPlaceholderText(ADD_COMMENT);
  await waitFor(() => expect(api.callsTo('GET /users/me')).toHaveLength(1));
  if (state === 'refused') await waitFor(() => expect(api.answered).toContain('GET /users/me'));
  expect(letterBeside(field)).toBe('');
  expect(field.closest('.flex.gap-3')?.querySelector('svg')).not.toBeNull();
});

it('does not ask for the name of a visitor who is not signed in', async () => {
  await reloadInNewMemory('/share/link');
  await screen.findByText('Sign in to view and add comments.');
  expect(api.callsTo('GET /users/me')).toHaveLength(0);
});

it('hides an email that an older server still sends', async () => {
  api.comments.push(
    { id: 'c1', authorUserId: 'beta-id', authorLabel: 'beta@example.com', body: 'from beta' },
    { id: 'c2', authorUserId: null, commenterId: { email: 'old@example.com' }, body: 'older' },
    { id: 'c3', authorUserId: 'g-id', authorLabel: 'Ana Costa', body: 'from ana' },
  );
  localStorage.setItem('token', issueToken('alpha'));
  await reloadInNewMemory('/share/link');
  await screen.findByText('from beta');
  expect(screen.getAllByText('Reviewer')).toHaveLength(2);
  expect(screen.getByText('Ana Costa')).toBeTruthy();
  expect(document.body.innerHTML).not.toContain('@example.com');
});

it.each([
  ['Owner', 'owner-id', 'Titular do CV', 'T'],
  ['Reviewer', 'someone', 'Revisor/a', 'R'],
  ['maria@example.com', 'someone', 'Revisor/a', 'R'],
  ['Deleted user', null, 'Conta eliminada', 'C'],
  // A linked account was not deleted, so this is what the person calls themselves.
  ['Deleted user', 'someone', 'Revisor/a', 'R'],
  ['Guest', null, 'Convidado', 'C'],
  ['Guest', 'someone', 'Revisor/a', 'R'],
  ['Titular do CV', 'someone', 'Revisor/a', 'R'],
  ['Owner Silva', 'someone', 'Owner Silva', 'O'],
  ['owner', 'someone', 'Revisor/a', 'R'],
])('shows "%s" by %s in Portuguese as "%s"', (label, authorUserId, shown, letter) => {
  showComments([label], 'pt', authorUserId);
  expect(letterBeside(screen.getByText(shown))).toBe(letter);
});

// The same names as in CommentAuthorNamesTest in server.
it.each([
  'Owner', 'oWNER', '  Owner  ', '\u200BOw\u200Dner\uFEFF', '\u00A0Owner\u3000', '\u3164Owner', 'Öwnér',
  'O\u0301wner', '\uFF2F\uFF37\uFF2E\uFF25\uFF32', '\uD835\uDC0Ewner', 'Owner.',
  '\u041Ewner', '\u039Fwn\u0435r', '\u041EWNER', '0wner',
  'Deleted user', 'DELETED   USER', 'Deleted\u00A0\u200Buser', 'Déleted user', 'De1eted user', 'DeIeted user',
  'Reviewer', 'reviewer', 'Revi\u00ADewer', 'Revi\u0435wer',
  'Guest', 'GUEST ',
  'Titular do CV', 'titular  do cv', 'T\u00EDtular do CV', 'TituIar do CV',
  'Revisor/a', 'REVISOR / A', 'Revisor\uFF0Fa',
  'Conta eliminada', 'conta\teliminada', 'Cónta eliminada',
  'Convidado', 'convidado\u2060',
])('treats the name "%s" as a fixed label', (name) => {
  expect(reviewerLabelFor(name)).toBe('Reviewer');
});

it.each(['Mark Owner', 'Owner Silva', 'Owner 2', 'Owen', 'Ana Convidado', 'Олег', 'Νίκος', '李娜', '😀'])(
  'keeps the name "%s"',
  (name) => expect(reviewerLabelFor(name)).toBe(name),
);

it('tells the owner from a person called Owner on the page of the owner', () => {
  showComments(['Owner'], 'pt', 'someone', 'Owner');
  expect(letterBeside(screen.getByText('Revisor/a'))).toBe('R');
  cleanup();
  showComments(['Owner'], 'pt', null, 'Owner');
  expect(screen.getByText('Revisor/a')).toBeTruthy();
  cleanup();
  showComments(['Owner'], 'pt', 'me', 'Owner');
  expect(letterBeside(screen.getByText('Titular do CV'))).toBe('T');
  expect(letterBeside(document.querySelector('textarea')!)).toBe('T');
});

it.each([
  ['Owner', 'O'],
  ['Deleted user', 'D'],
  ['  rui', 'R'],
  ['élise', 'É'],
  ['e\u0301lise', 'É'],
  ['😀 Ana', '😀'],
  ['𐐨da', '𐐀'],
])('shows the first letter of "%s"', (label, letter) => {
  showComments([label]);
  const name = screen.getByText((_, element) => element?.className === 'font-medium text-sm');
  expect(name.textContent).toBe(label.trim());
  expect(letterBeside(name)).toBe(letter);
});

it.each([
  ['en', 'Guest', 'G'],
  ['pt', 'Convidado', 'C'],
])('calls a comment without a name a guest (%s)', (language, label, letter) => {
  showComments([undefined, '   '], language);
  const names = screen.getAllByText(label);
  expect(names).toHaveLength(2);
  names.forEach((name) => expect(letterBeside(name)).toBe(letter));
  const field = document.querySelector('textarea')!;
  expect(letterBeside(field)).toBe(letter);
});
