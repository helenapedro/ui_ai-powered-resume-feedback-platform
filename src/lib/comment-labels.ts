/** The fixed labels `server` puts on comments; any other label is a person's name. */
export const OWNER_LABEL = 'Owner';
export const REVIEWER_LABEL = 'Reviewer';
export const DELETED_USER_LABEL = 'Deleted user';
/** On old comments written without an account. */
export const GUEST_LABEL = 'Guest';

/** How the fixed labels read in Portuguese. `CommentAuthorLabel` in `server` lists them too. */
export const PT_LABELS = {
  owner: 'Titular do CV',
  reviewer: 'Revisor/a',
  deletedUser: 'Conta eliminada',
  guest: 'Convidado',
};

/** Everything a reader cannot tell a name by: spaces, accents, punctuation, invisible characters. */
const IGNORED = /[^\p{L}\p{N}]|[\u115F\u1160\u3164\uFFA0]/gu;

/**
 * In each entry, the first letter replaces the others, which look like it: mostly Cyrillic and
 * Greek. Only the letters of the reserved labels. Keep in step with `CommentAuthorLabel`.
 */
const LOOKALIKES = [
  'a\u0430\u0410\u03B1\u0391\u0251',
  'c\u0441\u0421',
  'd\u0501\u0111\u0110',
  'e\u0435\u0415\u0395',
  'g\u0261',
  'ilL1\u0131\u0456\u0406\u03B9\u0399\u04CF\u04C0\u0142\u0141',
  'm\u041C\u039C',
  'n\u039D',
  'o0\u043E\u041E\u03BF\u039F\u00F8\u00D8\u0585',
  'r\u0433',
  's\u0455\u0405',
  't\u0442\u0422\u03C4\u03A4',
  'u\u03C5\u057D',
  'v\u03BD\u0475\u0474',
  'w\u051D\u051C\u0461\u03C9',
];
const REPLACEMENTS = new Map(
  LOOKALIKES.flatMap(([letter, ...others]) => others.map((other) => [other, letter] as const)),
);

const comparable = (name: string) =>
  [...name.normalize('NFKD').replace(IGNORED, '')]
    .map((character) => REPLACEMENTS.get(character) ?? character)
    .join('')
    .toLowerCase();

const RESERVED = new Set(
  [OWNER_LABEL, REVIEWER_LABEL, DELETED_USER_LABEL, GUEST_LABEL, ...Object.values(PT_LABELS)].map(comparable),
);

/** Whether the whole name reads like a fixed label. "Mark Owner" does not. */
export const isReservedLabel = (name: string) => RESERVED.has(comparable(name));

/** Same rule as `CommentAuthorLabel` in `server`: an email address is never shown as a name. */
export function withoutEmail(name: string | null | undefined): string {
  const label = name?.trim() ?? '';
  return /[^\s@]+@[^\s@]+/.test(label) ? REVIEWER_LABEL : label;
}

/** The label a share-link comment gets for a person with this name. */
export function reviewerLabelFor(fullName: string | null | undefined): string {
  const name = withoutEmail(fullName);
  return !name || isReservedLabel(name) ? REVIEWER_LABEL : name;
}
