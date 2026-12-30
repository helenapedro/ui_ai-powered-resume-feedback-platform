import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { ProgressReviewCard } from '@/components/ai-feedback/ProgressReviewCard';
import { VersionHistory } from '@/components/VersionHistory';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { formatDate } from '@/lib/dates';
import type { AiProgressDTO, ResumeVersion } from '@/types';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

function show(progressStatus: string, language: 'en' | 'pt') {
  localStorage.setItem('resume-feedback-language', language);
  const progress = {
    progressStatus,
    progressScore: 25,
    summary: 'Summary',
    improvedAreas: [],
    unchangedIssues: [],
    newIssues: [],
  } as unknown as AiProgressDTO;
  render(
    <LanguageProvider>
      <ProgressReviewCard
        baselineVersionNumber={1}
        currentVersionNumber={2}
        error={null}
        hasPreviousVersion
        isPending={false}
        isUnavailable={false}
        progress={progress}
      />
    </LanguageProvider>,
  );
}

it.each([
  ['REGREDIU', 'pt', 'Precisa de revisão'],
  ['Regressão', 'pt', 'Precisa de revisão'],
  ['DECLINED', 'pt', 'Precisa de revisão'],
  ['MELHOROU', 'en', 'Updated'],
  ['IMPROVED', 'en', 'Updated'],
  ['SEM_ALTERACOES', 'pt', 'Sem grande mudança'],
  ['ESTÁVEL', 'pt', 'Sem grande mudança'],
  ['UNCHANGED', 'en', 'No major change'],
  ['MISTO', 'pt', 'Misto'],
] as const)('shows the status %s in %s as "%s"', (status, language, label) => {
  show(status, language);
  expect(screen.getByText(label)).toBeTruthy();
});

it('names the compared versions in the language of the page', () => {
  show('IMPROVED', 'pt');
  expect(screen.getByText('Progresso da v1 para a v2')).toBeTruthy();
});

it('writes dates in the language of the page', () => {
  expect(formatDate('2026-12-30T12:00:00Z', 'pt')).toBe('30 dez 2026');
  expect(formatDate('2026-12-30T12:00:00Z', 'en')).toBe('Dec 30, 2026');
});

it('lists the versions with their dates', () => {
  localStorage.setItem('resume-feedback-language', 'pt');
  const version = {
    id: 'v1',
    versionNumber: 1,
    originalFilename: 'cv.pdf',
    contentType: 'application/pdf',
    createdAt: '2026-12-30T12:00:00Z',
  } as unknown as ResumeVersion;
  render(
    <LanguageProvider>
      <VersionHistory versions={[version]} currentVersionId="v1" isLoading={false} />
    </LanguageProvider>,
  );
  expect(screen.getByText(/^30 dez 2026/)).toBeTruthy();
});
