/** The fixed labels `server` puts on comments; any other label is a person's name. */
export const OWNER_LABEL = 'Owner';
export const REVIEWER_LABEL = 'Reviewer';
export const DELETED_USER_LABEL = 'Deleted user';

/** Same rule as `CommentAuthorLabel` in `server`: an email address is never shown as a name. */
export function withoutEmail(name: string | null | undefined): string {
  const label = name?.trim() ?? '';
  return /[^\s@]+@[^\s@]+/.test(label) ? REVIEWER_LABEL : label;
}

/** The label a share-link comment gets for a person with this name. */
export const reviewerLabelFor = (fullName: string | null | undefined) =>
  withoutEmail(fullName) || REVIEWER_LABEL;
