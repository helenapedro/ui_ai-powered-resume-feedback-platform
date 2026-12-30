import type { CareerProfileItemResponse, CareerSectionKind } from '@/types';

export interface CareerExperience {
  originProposalId: string;
  employer?: string;
  jobTitle?: string;
  startDate?: string;
  endDate?: string;
  responsibilities?: string;
  /** True when any field row carries an updatedAt: the experience was edited after confirmation. */
  edited: boolean;
}

export interface CareerSectionEntry {
  originProposalId: string;
  kind: CareerSectionKind;
  entry: string;
}

/** The server's order, also used on the generated resume. */
export const CAREER_SECTION_KINDS: CareerSectionKind[] = [
  'education',
  'training',
  'languages',
  'skills',
];

const CATEGORY_TO_SECTION: Record<string, CareerSectionKind> = {
  EDUCATION: 'education',
  TRAINING: 'training',
  LANGUAGE: 'languages',
  SKILL: 'skills',
};

const FIELD_TO_KEY: Record<string, keyof Omit<CareerExperience, 'originProposalId' | 'edited'>> = {
  employer: 'employer',
  job_title: 'jobTitle',
  start_date: 'startDate',
  end_date: 'endDate',
  responsibilities: 'responsibilities',
};

/**
 * Groups the flat profile items (creation order) into one experience per
 * proposal, preserving the order the experiences were confirmed in.
 * Items of other categories, such as section entries, are not experiences.
 * Unknown field keys are ignored so a future backend field cannot break the view.
 * An experience counts as edited when any of its field rows has an updatedAt.
 */
export function groupCareerProfileItems(items: CareerProfileItemResponse[]): CareerExperience[] {
  const groups: CareerExperience[] = [];
  const byProposal = new Map<string, CareerExperience>();

  for (const item of items) {
    if (item.category !== 'WORK_EXPERIENCE') continue;
    let group = byProposal.get(item.originProposalId);
    if (!group) {
      group = { originProposalId: item.originProposalId, edited: false };
      byProposal.set(item.originProposalId, group);
      groups.push(group);
    }
    if (item.updatedAt != null) {
      group.edited = true;
    }
    const key = FIELD_TO_KEY[item.fieldKey];
    if (key) {
      group[key] = item.factValue;
    }
  }

  return groups;
}

/** One task per line. Some sources start each line with a bullet, others do not. */
export function responsibilityLines(value = ''): string[] {
  return value
    .split('\n')
    .map((line) => line.replace(/^\s*[-•]\s*/, '').trim())
    .filter(Boolean);
}

/** The education, training, language, and skill entries, in creation order. */
export function careerSectionEntries(items: CareerProfileItemResponse[]): CareerSectionEntry[] {
  return items.flatMap((item) => {
    const kind = CATEGORY_TO_SECTION[item.category];
    return kind && item.fieldKey === 'entry'
      ? [{ originProposalId: item.originProposalId, kind, entry: item.factValue }]
      : [];
  });
}
