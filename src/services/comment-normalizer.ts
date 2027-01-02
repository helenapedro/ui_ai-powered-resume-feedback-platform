import { REVIEWER_LABEL, withoutEmail } from '@/lib/comment-labels';
import type { Comment, User } from '@/types';

type RawComment = Partial<Comment> & {
  _id?: string;
  commenterId?: Partial<User> | null;
  content?: string;
};

/** Never an email. Empty for a guest without a name; the screen supplies the word for it. */
function getAuthorLabel(comment: RawComment): string {
  return (
    withoutEmail(comment.authorLabel || comment.commenterId?.username) ||
    (comment.commenterId?.email ? REVIEWER_LABEL : '')
  );
}

export function normalizeComment(comment: RawComment): Comment {
  const id = comment.id || comment._id || '';
  const authorUserId = comment.authorUserId || comment.commenterId?.id || null;
  const body = comment.body || comment.content || '';

  return {
    id,
    resumeVersionId: comment.resumeVersionId || '',
    authorUserId,
    authorLabel: getAuthorLabel(comment),
    // An older server does not send it.
    authorIsOwner: comment.authorIsOwner === true,
    body,
    anchorRef: comment.anchorRef ?? null,
    parentCommentId: comment.parentCommentId ?? null,
    createdAt: comment.createdAt || new Date().toISOString(),
    updatedAt: comment.updatedAt ?? null,
    resumeId: comment.resumeId,
  };
}

export function normalizeComments(comments: RawComment[]): Comment[] {
  return comments.map(normalizeComment);
}
