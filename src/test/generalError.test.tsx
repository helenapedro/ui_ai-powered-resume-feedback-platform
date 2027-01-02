import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { installFakeApi, issueToken } from './fakeApi';
import { clickButton, enterText, interviewOf, openApp, user } from './appDriver';

/** What the server says for every unexpected failure, whatever the code. */
const MESSAGE = 'Something went wrong. Please try again.';
const PORTUGUESE = 'Algo correu mal. Tente novamente.';
const RESUME = '/resume/alpha-resume';
let api: ReturnType<typeof installFakeApi>;

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  api = installFakeApi();
  localStorage.setItem('token', issueToken('alpha'));
  localStorage.setItem('resume-feedback-language', 'pt');
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const breakRoute = (route: string, code = 'INTERNAL_ERROR') =>
  api.reply(route, 500, { status: 500, code, message: MESSAGE, traceId: '' });

const expectPortuguese = async () => {
  expect((await screen.findAllByText(PORTUGUESE)).length).toBeGreaterThan(0);
  expect(screen.queryAllByText(MESSAGE)).toHaveLength(0);
};

async function upload(prompt: string, submit: string) {
  breakRoute('POST /resumes', 'STORAGE_ERROR');
  openApp('/upload');
  await screen.findByText(prompt);
  fireEvent.change(document.getElementById('file-upload')!, {
    target: { files: [new File(['%PDF'], 'cv.pdf', { type: 'application/pdf' })] },
  });
  await clickButton(submit);
}

it('explains a failed upload in Portuguese', async () => {
  await upload('Arraste e solte o seu CV aqui', 'Carregar CV');
  await expectPortuguese();
});

it('explains a failed upload in English', async () => {
  localStorage.setItem('resume-feedback-language', 'en');
  await upload('Drag and drop your resume here', 'Upload Resume');
  expect((await screen.findAllByText(MESSAGE)).length).toBeGreaterThan(0);
});

it('explains a failed deletion of a resume in Portuguese', async () => {
  breakRoute('DELETE /resumes/alpha-resume');
  openApp(RESUME);
  await clickButton('Eliminar');
  await screen.findByRole('alertdialog');
  const buttons = screen.getAllByRole('button', { name: 'Eliminar' });
  await user.click(buttons[buttons.length - 1]);
  await expectPortuguese();
});

it('explains a comment that failed in Portuguese and keeps its text', async () => {
  breakRoute('POST /resumes/alpha-resume/versions/v1/comments');
  openApp(RESUME);
  await user.click(await screen.findByRole('tab', { name: 'Comentários', hidden: true }));
  const field = (await screen.findByPlaceholderText(
    'Adicione um comentário de revisão para esta versão',
  )) as HTMLTextAreaElement;
  await enterText(field, 'um comentário');
  await clickButton('Adicionar comentário');
  await expectPortuguese();
  expect(field.value).toBe('um comentário');
});

it('explains an interview answer that failed in Portuguese and keeps its text', async () => {
  breakRoute('POST /career-profile/sessions/alpha-session/messages');
  openApp(interviewOf('alpha'));
  const field = (await screen.findByPlaceholderText('Descreva a sua experiência profissional...')) as HTMLTextAreaElement;
  await waitFor(() => expect(field.disabled).toBe(false));
  await enterText(field, 'uma resposta');
  await clickButton('Enviar');
  await expectPortuguese();
  expect(field.value).toBe('uma resposta');
});

it.each([
  ['pt', 'Alvos', 'Análise direcionada falhou.'],
  ['en', 'Targets', 'Targeted review failed.'],
])('explains a failed comparison without details (%s)', async (language, tab, text) => {
  localStorage.setItem('resume-feedback-language', language);
  const at = '2026-01-15T10:00:00Z';
  const version = (id: string, versionNumber: number) => ({
    id,
    versionNumber,
    originalFilename: 'cv.pdf',
    contentType: 'application/pdf',
    createdAt: at,
  });
  api.reply('GET /resumes/alpha-resume', 200, {
    resume: { id: 'alpha-resume', title: 'alpha resume', currentVersionId: 'v1', createdAt: at },
    versions: [version('v1', 1), version('v2', 2)],
  });
  const targets = '/resumes/alpha-resume/target-opportunities';
  api.reply(`GET ${targets}`, 200, [
    {
      id: 't1',
      sourceResumeVersionId: 'v1',
      opportunityType: 'JOB',
      description: 'Example',
      requirements: [],
      createdAt: at,
    },
  ]);
  api.reply(`GET ${targets}/links`, 200, [
    { id: 'l1', targetOpportunityId: 't1', targetedResumeVersionId: 'v2' },
  ]);
  api.reply(`GET ${targets}/t1/versions/v2/comparisons/latest-job`, 200, {
    id: 'c1',
    status: 'FAILED',
    errorCode: 'INTERNAL_ERROR',
    errorDetail: null,
  });
  openApp(RESUME);
  await user.click(await screen.findByRole('tab', { name: tab, hidden: true }));
  await screen.findByText(text);
});
