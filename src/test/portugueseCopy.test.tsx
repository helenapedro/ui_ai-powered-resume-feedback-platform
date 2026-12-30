import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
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
