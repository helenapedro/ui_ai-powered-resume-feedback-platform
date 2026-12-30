import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { errorText } from '@/lib/server-errors';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, enterText, openApp, user } from './appDriver';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  installFakeApi();
  localStorage.setItem('token', issueToken('alpha'));
  localStorage.setItem('resume-feedback-language', 'pt');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('refuses a file that is not a PDF in Portuguese', async () => {
  openApp('/upload');
  await screen.findByText('Arraste e solte o seu CV aqui');
  const input = document.getElementById('file-upload') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [new File(['x'], 'cv.txt', { type: 'text/plain' })] } });
  expect((await screen.findAllByText('Só são aceites ficheiros PDF.')).length).toBeGreaterThan(0);
});

it('describes an upload for a target in Portuguese', async () => {
  openApp('/upload?resumeId=alpha-resume&targetOpportunityId=t1');
  await screen.findByText('Carregar versão direcionada');
  await screen.findByRole('button', { name: 'Adicionar versão direcionada' });
});

it('counts the search results in Portuguese', async () => {
  openApp('/my-resumes');
  await screen.findByText('alpha resume');
  await enterText(screen.getByPlaceholderText('Pesquisar fluxos'), 'alpha');
  await screen.findByText('1 fluxo encontrado');
});

it('explains a weak target in Portuguese', async () => {
  openApp('/resume/alpha-resume');
  await user.click(await screen.findByRole('tab', { name: 'Alvos', hidden: true }));
  await clickButton('Novo alvo');
  await enterText(await screen.findByLabelText('Descrição'), 'curto');
  await clickButton('Guardar');
  await screen.findByText(/A descrição precisa de pelo menos 80 caracteres/);
  expect(screen.getAllByText('Emprego').length).toBeGreaterThan(0);
});

it('keeps unsaved profile edits when the language changes', async () => {
  openApp('/profile');
  const phone = (await screen.findByLabelText('Telefone')) as HTMLInputElement;
  await enterText(phone, '912345678');
  await clickButton('Idioma');
  await screen.findByText('You have unsaved changes.');
  expect((screen.getByLabelText('Phone') as HTMLInputElement).value).toBe('912345678');
});

it('explains registration problems in Portuguese', async () => {
  localStorage.removeItem('token');
  openApp('/auth');
  await clickButton('Continuar com email');
  await user.click(await screen.findByRole('tab', { name: 'Criar conta', hidden: true }));
  await waitFor(() => expect(document.getElementById('register-email')).toBeTruthy());
  await enterText(document.getElementById('register-email')!, 'new@example.com');
  await enterText(document.getElementById('register-password')!, 'abc');
  await enterText(document.getElementById('register-confirm')!, 'abc');
  await clickButton('Criar workspace');
  await screen.findAllByText('A palavra-passe deve ter pelo menos 6 caracteres.');
});

it('shows the public shared CV page in Portuguese', async () => {
  localStorage.removeItem('token');
  openApp('/share/link');
  await screen.findByText('CV partilhado');
  await screen.findByText('Entre para ver e adicionar comentários.');
  expect(screen.getByText('Visualizar e comentar')).toBeTruthy();
});

it('translates known server messages and keeps the others', () => {
  const t = (key: string) => key;
  expect(errorText(new Error('invalid credentials'), t, 'auth.registerErrorDescription')).toBe('auth.invalidCredentials');
  expect(errorText(new Error('Share link has expired'), t, 'shared.invalid')).toBe('shared.expired');
  expect(errorText(new Error('Something specific'), t, 'shared.invalid')).toBe('Something specific');
  expect(errorText(null, t, 'shared.invalid')).toBe('shared.invalid');
});

it('lets a visitor without an account change the language of a shared CV', async () => {
  localStorage.clear();
  openApp('/share/link');
  await screen.findByText('Shared Resume');
  await clickButton('Language');
  await screen.findByText('CV partilhado');
  await clickButton('Idioma');
  await screen.findByText('Shared Resume');
});

it.each([
  ['/privacy', 'Última atualização: 13 de junho de 2026'],
  ['/terms', 'Última atualização: 13 de junho de 2026'],
  ['/featured', 'Projeto em destaque'],
  ['/nowhere', 'Página não encontrada'],
])('shows %s in Portuguese', async (path, text) => {
  localStorage.removeItem('token');
  openApp(path);
  await screen.findByText(text);
});
