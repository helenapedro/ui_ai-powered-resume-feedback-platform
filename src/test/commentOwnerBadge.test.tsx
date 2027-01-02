import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CommentList } from '@/components/CommentList';
import { AuthContext, type AuthContextType } from '@/contexts/auth-context';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { normalizeComment } from '@/services/comment-normalizer';
import { installFakeApi, issueToken } from './fakeApi';
import { reloadInNewMemory, user } from './appDriver';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Raw = Parameters<typeof normalizeComment>[0];

/** The row of one comment: the letter, then the texts beside it up to the date. */
function showComment(raw: Raw, language = 'en') {
  localStorage.setItem('resume-feedback-language', language);
  render(
    <LanguageProvider>
      <AuthContext.Provider value={{ user: null } as AuthContextType}>
        <CommentList
          comments={[normalizeComment({ id: 'c', authorUserId: 'someone', body: 'the comment', ...raw })]}
          isLoading={false}
          onAddComment={async () => undefined}
        />
      </AuthContext.Provider>
    </LanguageProvider>,
  );
  return rowOf('the comment');
}

function rowOf(body: string) {
  const row = screen.getByText(body).closest<HTMLElement>('.flex.gap-3')!;
  const header = row.querySelector('.flex-wrap')!;
  return {
    row,
    letter: row.firstElementChild?.textContent,
    texts: [...header.children].slice(0, -1).map((element) => element.textContent),
  };
}

const isBadge = (element: HTMLElement) => element.className.includes('rounded-full');

it.each([
  ['en', 'Owner', ['Resume owner'], 'O'],
  ['pt', 'Owner', ['Titular do CV'], 'T'],
  ['en', 'Olga Silva', ['Olga Silva', 'Resume owner'], 'O'],
  ['pt', 'Olga Silva', ['Olga Silva', 'Titular do CV'], 'O'],
  // An owner without a usable name, through their own share link.
  ['en', 'Reviewer', ['Resume owner'], 'R'],
  ['pt', 'Reviewer', ['Titular do CV'], 'R'],
])('marks the owner (%s, "%s")', (language, authorLabel, texts, letter) => {
  const shown = showComment({ authorLabel, authorIsOwner: true }, language);
  expect(shown.texts).toEqual(texts);
  expect(shown.letter).toBe(letter);
  const badge = within(shown.row).getByText(texts[texts.length - 1]);
  expect(isBadge(badge)).toBe(true);
  expect(badge.closest('[aria-hidden]')).toBeNull();
});

it.each([
  ['en', 'Owner', 'Owner'],
  ['pt', 'Owner', 'Titular do CV'],
  ['en', 'Olga Silva', 'Olga Silva'],
  ['en', 'Resume owner', 'Resume owner'],
  ['pt', 'Dono do CV', 'Dono do CV'],
])('shows no badge unless the server says so (%s, "%s")', (language, authorLabel, text) => {
  // Missing from an older server; the others are not exactly true.
  for (const authorIsOwner of [undefined, false, null, 'true', 1]) {
    const shown = showComment({ authorLabel, authorIsOwner } as Raw, language);
    expect(shown.texts).toEqual([text]);
    expect(isBadge(within(shown.row).getByText(text))).toBe(false);
    cleanup();
  }
});

it('shows a name as plain text, also beside the badge', () => {
  const name = '<b class="rounded-full">Resume owner</b>';
  const { row, texts } = showComment({ authorLabel: name, authorIsOwner: true });
  expect(texts).toEqual([name, 'Resume owner']);
  expect(row.querySelector('b')).toBeNull();
});

it('tells the owner from a person called "Resume owner" on a share page', async () => {
  const api = installFakeApi();
  api.comments.push(
    { id: 'c1', authorUserId: 'owner-id', authorLabel: 'Owner', authorIsOwner: true, body: 'from the page' },
    { id: 'c2', authorUserId: 'owner-id', authorLabel: 'Olga Silva', authorIsOwner: true, body: 'from the link' },
    { id: 'c3', authorUserId: 'beta-id', authorLabel: 'Resume owner', authorIsOwner: false, body: 'from another' },
    { id: 'c4', authorUserId: null, authorLabel: 'Deleted user', authorIsOwner: false, body: 'from nobody' },
  );
  localStorage.setItem('token', issueToken('alpha'));
  await reloadInNewMemory('/share/link');
  await screen.findByText('from the page');

  expect(rowOf('from the page').texts).toEqual(['Resume owner']);
  expect(rowOf('from the link').texts).toEqual(['Olga Silva', 'Resume owner']);
  expect(rowOf('from another').texts).toEqual(['Resume owner']);
  expect(rowOf('from nobody').texts).toEqual(['Deleted user']);
  expect(screen.getAllByText('Resume owner').map(isBadge)).toEqual([true, true, false]);

  await user.click(screen.getByRole('button', { name: /language|idioma|portugu/i }));
  expect(rowOf('from the page').texts).toEqual(['Titular do CV']);
  expect(rowOf('from the link').texts).toEqual(['Olga Silva', 'Titular do CV']);
  expect(rowOf('from another').texts).toEqual(['Resume owner']);
});
