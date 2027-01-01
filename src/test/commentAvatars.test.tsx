import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CommentList } from '@/components/CommentList';
import { AuthContext, type AuthContextType } from '@/contexts/auth-context';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { normalizeComment } from '@/services/comment-normalizer';
import { installFakeApi, issueToken } from './fakeApi';
import { openApp, user } from './appDriver';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  installFakeApi();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const ADD_COMMENT = 'Add a review comment for this version';

/** The letter in the row of a name, or of the field for a new comment. */
const letterBeside = (element: HTMLElement) =>
  element.closest('.flex.gap-3')?.firstElementChild?.textContent;

function showComments(labels: (string | undefined)[], language = 'en') {
  localStorage.setItem('resume-feedback-language', language);
  const comments = labels.map((authorLabel, index) =>
    normalizeComment({ id: `c${index}`, authorLabel, body: `comment ${index}` }),
  );
  return render(
    <LanguageProvider>
      <AuthContext.Provider value={{ user: null } as AuthContextType}>
        <CommentList comments={comments} isLoading={false} onAddComment={async () => undefined} />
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

it.each(['alpha', 'beta'])('shows %s their own letter on a share page', async (name) => {
  localStorage.setItem('token', issueToken(name));
  openApp('/share/link');
  const field = await screen.findByPlaceholderText(ADD_COMMENT);
  await waitFor(() => expect(letterBeside(field)).toBe(name[0].toUpperCase()));
  // Only the letter: the address itself is not put on the page.
  expect(document.body.textContent).not.toContain(`${name}@example.com`);
});

it.each([
  ['Owner', 'O'],
  ['maria@example.com', 'M'],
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
