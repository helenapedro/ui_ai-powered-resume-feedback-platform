import type { TranslationKey } from '@/contexts/LanguageContext';
import { CAREER_SECTION_TITLES, responsibilityLines } from '@/lib/career-profile';
import type { CareerInterviewTopic, CareerSectionKind } from '@/types';

/** The server refuses more in one interview, all lines together. */
export const MAX_TOPIC_ENTRY_LENGTH = 1000;
export const MAX_TOPIC_ENTRIES = 50;

/** The server's word for "there is none, or it is not known". Never shown or saved. */
const DECLINED = '-';

export interface CareerTopic {
  topic: CareerInterviewTopic;
  /** The profile section it fills, also its name in the address. Null for a job. */
  section: CareerSectionKind | null;
  label: TranslationKey;
  /** What the interview collects, in the order it asks. */
  fields: { key: string; label: TranslationKey }[];
  opening: TranslationKey;
  openingNext: TranslationKey;
  addAnother: TranslationKey;
  /** One interview may end in several entries, one per line. */
  hasSeveralEntries: boolean;
}

const section = (
  topic: CareerInterviewTopic,
  kind: CareerSectionKind,
  opening: TranslationKey,
  addAnother: TranslationKey,
  fields: CareerTopic['fields'] | null = null,
): CareerTopic => ({
  topic,
  section: kind,
  label: CAREER_SECTION_TITLES[kind],
  fields: fields ?? [{ key: 'entry', label: CAREER_SECTION_TITLES[kind] }],
  opening,
  openingNext: opening,
  addAnother,
  hasSeveralEntries: fields === null,
});

/** Everything a guided interview can be about. A job is the default. */
export const CAREER_TOPICS: CareerTopic[] = [
  {
    topic: 'WORK_EXPERIENCE',
    section: null,
    label: 'careerProfile.workExperience',
    fields: [
      { key: 'employer', label: 'careerInterview.fieldEmployer' },
      { key: 'job_title', label: 'careerInterview.fieldJobTitle' },
      { key: 'start_date', label: 'careerInterview.fieldStartDate' },
      { key: 'end_date', label: 'careerInterview.fieldEndDate' },
      { key: 'responsibilities', label: 'careerInterview.fieldResponsibilities' },
    ],
    opening: 'careerInterview.opening',
    openingNext: 'careerInterview.openingNext',
    addAnother: 'careerProfile.addExperience',
    hasSeveralEntries: false,
  },
  section('EDUCATION', 'education', 'careerTopic.openingEducation', 'careerTopic.addEducation', [
    { key: 'title', label: 'careerTopic.fieldQualification' },
    { key: 'institution', label: 'careerTopic.fieldInstitution' },
    { key: 'period', label: 'careerTopic.fieldPeriod' },
  ]),
  section('TRAINING', 'training', 'careerTopic.openingTraining', 'careerTopic.addTraining', [
    { key: 'title', label: 'careerTopic.fieldCourse' },
    { key: 'institution', label: 'careerTopic.fieldProvider' },
    { key: 'period', label: 'careerTopic.fieldPeriod' },
  ]),
  section('LANGUAGE', 'languages', 'careerTopic.openingLanguages', 'careerTopic.addLanguages'),
  section('SKILL', 'skills', 'careerTopic.openingSkills', 'careerTopic.addSkills'),
];

export const JOB_TOPIC = CAREER_TOPICS[0];

/** A server that predates topics names none: its interviews are about jobs. */
export const careerTopic = (topic: string | null | undefined): CareerTopic =>
  CAREER_TOPICS.find((one) => one.topic === topic) ?? JOB_TOPIC;

export const careerTopicFromAddress = (name: string | null): CareerTopic =>
  CAREER_TOPICS.find((one) => one.section !== null && one.section === name) ?? JOB_TOPIC;

/** The search part of the address that starts an interview on a topic. */
export const guidedInterviewParams = ({ section: name }: CareerTopic): Record<string, string> =>
  name ? { mode: 'guided', topic: name } : { mode: 'guided' };

export const isDeclined = (value: string | undefined) => value?.trim() === DECLINED;

/** One entry per line, without bullets, blank lines, or a lone dash. */
export const entryLines = responsibilityLines;

/**
 * The entries an interview would add as things stand. Before the server has
 * put the entry together, it is made of the parts collected so far.
 */
export function pendingEntries(facts: Record<string, string>): string[] {
  if (facts.entry) return entryLines(facts.entry);
  const parts = [facts.title, facts.institution, facts.period].filter(
    (part) => part?.trim() && !isDeclined(part),
  );
  return parts.length > 0 ? [parts.join(', ')] : [];
}
