import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { ApiError } from '@/services/api-errors';
import { MoreHorizontal, Send, UserRound } from 'lucide-react';
import {
  DELETED_USER_LABEL,
  GUEST_LABEL,
  isReservedLabel,
  OWNER_LABEL,
  PT_LABELS,
  REVIEWER_LABEL,
} from '@/lib/comment-labels';
import { formatTimeAgo } from '@/lib/dates';
import { errorText } from '@/lib/server-errors';
import type { Comment, User } from '@/types';
import { useAuth } from '@/contexts/useAuth';
import { useLanguage } from '@/contexts/LanguageContext';

export const canEditComment = (comment: Comment, currentUser: User | null | undefined) =>
  Boolean(currentUser?.id && comment.authorUserId === currentUser.id);

export const canDeleteComment = (
  comment: Comment,
  currentUser: User | null | undefined,
  resumeOwnerId?: string
) =>
  Boolean(
    currentUser?.id &&
      (comment.authorUserId === currentUser.id || resumeOwnerId === currentUser.id)
  );

function isForbiddenError(error: unknown) {
  return error instanceof ApiError && error.status === 403;
}

/** The first whole character, so accents and emoji are not cut in half. */
const initialOf = (name: string) => [...name.trim().normalize('NFC')][0]?.toUpperCase();

interface CommentListProps {
  comments: Comment[];
  isLoading: boolean;
  onAddComment: (content: string, guestLabel?: string) => Promise<void>;
  onEditComment?: (commentId: string, content: string) => Promise<void>;
  onDeleteComment?: (commentId: string) => Promise<void>;
  resumeOwnerId?: string;
  /** The name the server puts on this person's comments here, once known. */
  ownLabel?: string;
}

export function CommentList({
  comments,
  isLoading,
  onAddComment,
  onEditComment,
  onDeleteComment,
  resumeOwnerId,
  ownLabel,
}: CommentListProps) {
  const { user } = useAuth();
  const { language, t } = useLanguage();
  const [newComment, setNewComment] = useState('');
  const [guestLabel, setGuestLabel] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deniedEditIds, setDeniedEditIds] = useState<string[]>([]);
  const [deniedDeleteIds, setDeniedDeleteIds] = useState<string[]>([]);
  const copy = language === 'pt'
    ? {
        forbidden: 'Não tem permissão para alterar este comentário.',
        addError: 'Não foi possível adicionar o comentário.',
        updateError: 'Não foi possível atualizar o comentário.',
        deleteError: 'Não foi possível eliminar o comentário.',
        ...PT_LABELS,
        ownerBadge: PT_LABELS.owner,
        guestPlaceholder: 'O seu nome (ex.: Recrutador/a)',
        commentPlaceholder: 'Adicione um comentário de revisão para esta versão',
        addComment: 'Adicionar comentário',
        empty: 'Ainda não há comentários de revisão para esta versão.',
        edited: 'editado',
        actions: 'Ações do comentário',
        edit: 'Editar',
        delete: 'Eliminar',
        deleteTitle: 'Eliminar comentário?',
        deleteDescription: 'Esta ação não pode ser desfeita.',
        cancel: 'Cancelar',
        save: 'Guardar',
      }
    : {
        forbidden: 'You do not have permission to change this comment.',
        addError: 'Unable to add comment.',
        updateError: 'Unable to update comment.',
        deleteError: 'Unable to delete comment.',
        guest: GUEST_LABEL,
        owner: OWNER_LABEL,
        ownerBadge: 'Resume owner',
        reviewer: REVIEWER_LABEL,
        deletedUser: DELETED_USER_LABEL,
        guestPlaceholder: 'Your name (e.g. Recruiter, Hiring Manager)',
        commentPlaceholder: 'Add a review comment for this version',
        addComment: 'Add Comment',
        empty: 'No review comments yet for this version.',
        edited: 'edited',
        actions: 'Comment actions',
        edit: 'Edit',
        delete: 'Delete',
        deleteTitle: 'Delete comment?',
        deleteDescription: 'This action cannot be undone.',
        cancel: 'Cancel',
        save: 'Save',
      };

  // Only known on the owner's own page. A share page relies on the server for "Owner".
  const ownerId = resumeOwnerId ?? (ownLabel === OWNER_LABEL ? user?.id : undefined);

  /** Translates the server's fixed labels; a name that only reads like one becomes "Reviewer". */
  const shownLabel = (label: string, authorUserId: string | null) => {
    if (!label) return copy.guest;
    if (!isReservedLabel(label)) return label;
    if (label === OWNER_LABEL && (!ownerId || authorUserId === ownerId)) return copy.owner;
    if (label === DELETED_USER_LABEL && !authorUserId) return copy.deletedUser;
    if (label === GUEST_LABEL && !authorUserId) return copy.guest;
    return copy.reviewer;
  };
  const fieldLabel = user ? ownLabel && shownLabel(ownLabel, user.id) : copy.guest;

  const handleSubmit = async () => {
    if (!newComment.trim()) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await onAddComment(newComment, user ? undefined : guestLabel || undefined);
      setNewComment('');
      setGuestLabel('');
    } catch (error) {
      setActionError(error instanceof Error ? errorText(error, t, 'shared.tryAgain') : copy.addError);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (commentId: string) => {
    if (!editText.trim() || !onEditComment) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await onEditComment(commentId, editText);
      setEditingId(null);
      setEditText('');
    } catch (error) {
      if (isForbiddenError(error)) {
        setDeniedEditIds((ids) => [...new Set([...ids, commentId])]);
        setEditingId(null);
        setEditText('');
        setActionError(copy.forbidden);
        return;
      }

      setActionError(error instanceof Error ? errorText(error, t, 'shared.tryAgain') : copy.updateError);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!onDeleteComment) return;
    setActionError(null);
    try {
      await onDeleteComment(commentId);
    } catch (error) {
      if (isForbiddenError(error)) {
        setDeniedDeleteIds((ids) => [...new Set([...ids, commentId])]);
        setActionError(copy.forbidden);
        return;
      }

      setActionError(error instanceof Error ? errorText(error, t, 'shared.tryAgain') : copy.deleteError);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((index) => (
          <div key={index} className="flex gap-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-3">
        <Avatar>
          <AvatarFallback className="bg-primary text-primary-foreground">
            {fieldLabel ? initialOf(fieldLabel) : <UserRound className="h-5 w-5" aria-hidden />}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 space-y-2">
          {!user && (
            <Input
              placeholder={copy.guestPlaceholder}
              value={guestLabel}
              onChange={(event) => setGuestLabel(event.target.value)}
              className="mb-2"
            />
          )}
          <Textarea
            placeholder={copy.commentPlaceholder}
            value={newComment}
            onChange={(event) => setNewComment(event.target.value)}
            className="min-h-[80px]"
          />
          <Button onClick={handleSubmit} disabled={!newComment.trim() || isSubmitting} size="sm" className="h-auto min-h-9 max-w-full whitespace-normal">
            <Send className="h-4 w-4 mr-2" />
            {copy.addComment}
          </Button>
        </div>
      </div>

      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}

      {comments.length === 0 ? (
        <p className="text-center text-muted-foreground py-8">{copy.empty}</p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => {
            const commentId = comment.id;
            const authorLabel = shownLabel(comment.authorLabel.trim(), comment.authorUserId);
            // Beside the badge, "Owner" would repeat it and "Reviewer" would contradict it.
            const showName = !comment.authorIsOwner || !isReservedLabel(authorLabel);
            const canEdit =
              Boolean(onEditComment) &&
              canEditComment(comment, user) &&
              !deniedEditIds.includes(commentId);
            const canDelete =
              Boolean(onDeleteComment) &&
              canDeleteComment(comment, user, resumeOwnerId) &&
              !deniedDeleteIds.includes(commentId);
            const showActions = canEdit || canDelete;
            return (
              <div key={commentId} className="flex gap-3">
                <Avatar>
                  <AvatarFallback className="bg-secondary text-secondary-foreground">
                    {initialOf(authorLabel)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 [overflow-wrap:anywhere]">
                      {showName && <span className="font-medium text-sm">{authorLabel}</span>}
                      {comment.authorIsOwner && <Badge>{copy.ownerBadge}</Badge>}
                      <span className="text-xs text-muted-foreground">
                        {formatTimeAgo(comment.createdAt, language)}
                      </span>
                      {comment.updatedAt && (
                        <span className="text-xs text-muted-foreground">
                          {copy.edited} {formatTimeAgo(comment.updatedAt, language)}
                        </span>
                      )}
                    </div>
                    {showActions && (
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                              <span className="sr-only">{copy.actions}</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {canEdit && (
                              <DropdownMenuItem
                                onSelect={() => {
                                  setActionError(null);
                                  setEditingId(commentId);
                                  setEditText(comment.body);
                                }}
                              >
                                {copy.edit}
                              </DropdownMenuItem>
                            )}
                            {canDelete && (
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onSelect={(event) => event.preventDefault()}
                                >
                                  {copy.delete}
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>{copy.deleteTitle}</AlertDialogTitle>
                            <AlertDialogDescription>{copy.deleteDescription}</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{copy.cancel}</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(commentId)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              {copy.delete}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                  {editingId === commentId ? (
                    <div className="space-y-2 mt-2">
                      <Textarea
                        value={editText}
                        onChange={(event) => setEditText(event.target.value)}
                        className="min-h-[60px]"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleEdit(commentId)} disabled={isSubmitting}>
                          {copy.save}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(null);
                            setEditText('');
                          }}
                        >
                          {copy.cancel}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm mt-1 text-muted-foreground">{comment.body}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
