import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MessagesSquare, Pencil, Plus, Trash2 } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useLanguage, type TranslationKey } from '@/contexts/LanguageContext';
import {
  useCreateCareerSectionEntryMutation,
  useDeleteCareerSectionEntryMutation,
  useUpdateCareerSectionEntryMutation,
} from '@/features/career-profile/queries';
import { useToast } from '@/hooks/use-toast';
import type { CareerSectionEntry } from '@/lib/career-profile';
import { careerTopicFromAddress, guidedInterviewParams } from '@/lib/career-topics';
import type { CareerSectionKind } from '@/types';

/** The server refuses longer entries. */
const MAX_ENTRY_LENGTH = 1024;

const SECTION_COPY: Record<CareerSectionKind, { title: TranslationKey; example: TranslationKey }> =
  {
    education: {
      title: 'careerProfile.sectionEducation',
      example: 'careerProfile.sectionEducationExample',
    },
    training: {
      title: 'careerProfile.sectionTraining',
      example: 'careerProfile.sectionTrainingExample',
    },
    languages: {
      title: 'careerProfile.sectionLanguages',
      example: 'careerProfile.sectionLanguagesExample',
    },
    skills: {
      title: 'careerProfile.sectionSkills',
      example: 'careerProfile.sectionSkillsExample',
    },
  };

function SectionEntryRow({ item }: { item: CareerSectionEntry }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  const updateMutation = useUpdateCareerSectionEntryMutation(item.originProposalId);
  const deleteMutation = useDeleteCareerSectionEntryMutation(item.originProposalId);
  const isBusy = updateMutation.isPending || deleteMutation.isPending;

  const showError = (title: TranslationKey, description: TranslationKey) =>
    toast({ variant: 'destructive', title: t(title), description: t(description) });

  const save = (event: FormEvent) => {
    event.preventDefault();
    const entry = draft?.trim();
    if (!entry || isBusy) return;
    if (entry === item.entry) {
      setDraft(null);
      return;
    }
    updateMutation.mutate(entry, {
      onSuccess: () => setDraft(null),
      // The field stays open with the text, so it can be tried again.
      onError: () =>
        showError('careerProfile.editErrorTitle', 'careerProfile.editErrorDescription'),
    });
  };

  if (draft !== null) {
    return (
      <li>
        <form onSubmit={save} className="flex flex-wrap items-center gap-2">
          <Input
            autoFocus
            value={draft}
            maxLength={MAX_ENTRY_LENGTH}
            disabled={isBusy}
            onChange={(event) => setDraft(event.target.value)}
            aria-label={t('careerProfile.editEntry', { entry: item.entry })}
            className="min-w-0 flex-1 basis-48"
          />
          <Button type="submit" size="sm" disabled={isBusy || !draft.trim()}>
            {isBusy ? t('careerProfile.saving') : t('careerProfile.saveEntry')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isBusy}
            onClick={() => setDraft(null)}
          >
            {t('details.cancel')}
          </Button>
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-start gap-2">
      <span className="min-w-0 flex-1 whitespace-pre-line break-words py-1.5 text-sm">
        {item.entry}
      </span>
      <Button
        size="icon"
        variant="ghost"
        disabled={isBusy}
        onClick={() => setDraft(item.entry)}
        aria-label={t('careerProfile.editEntry', { entry: item.entry })}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            disabled={isBusy}
            aria-label={t('careerProfile.deleteEntry', { entry: item.entry })}
          >
            {deleteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('careerProfile.deleteEntryTitle')}</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              {t('careerProfile.deleteEntryDescription', { entry: item.entry })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('details.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                deleteMutation.mutate(undefined, {
                  onError: () =>
                    showError(
                      'careerProfile.deleteEntryErrorTitle',
                      'careerProfile.deleteErrorDescription',
                    ),
                })
              }
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t('details.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

interface CareerSectionCardProps {
  kind: CareerSectionKind;
  entries: CareerSectionEntry[];
}

/** One profile section. Typing an entry here is the person's confirmation. */
export function CareerSectionCard({ kind, entries }: CareerSectionCardProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [newEntry, setNewEntry] = useState('');
  const createMutation = useCreateCareerSectionEntryMutation();
  const title = t(SECTION_COPY[kind].title);

  const add = (event: FormEvent) => {
    event.preventDefault();
    const entry = newEntry.trim();
    if (!entry || createMutation.isPending) return;
    const known = new Set(entries.map((item) => item.originProposalId));
    createMutation.mutate(
      { section: kind, entry },
      {
        onSuccess: (saved) => {
          setNewEntry('');
          // The server answers a repeated entry with the existing one.
          if (known.has(saved.originProposalId)) {
            toast({ title: t('careerProfile.entryExists') });
          }
        },
        // The text stays in the field, so it can be tried again.
        onError: () =>
          toast({
            variant: 'destructive',
            title: t('careerProfile.addEntryErrorTitle'),
            description: t('careerProfile.editErrorDescription'),
          }),
      },
    );
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold leading-tight">{title}</h2>
            <Badge variant="secondary">{entries.length}</Badge>
          </div>
          <Button asChild size="sm" variant="ghost">
            <Link
              to={`/career-profile/interview?${new URLSearchParams(
                guidedInterviewParams(careerTopicFromAddress(kind)),
              )}`}
              aria-label={t('careerTopic.addByInterviewTo', { section: title })}
            >
              <MessagesSquare className="mr-2 h-4 w-4" />
              {t('careerTopic.addByInterview')}
            </Link>
          </Button>
        </div>
        {entries.length > 0 ? (
          <ul className="space-y-1">
            {entries.map((item) => (
              <SectionEntryRow key={item.originProposalId} item={item} />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t('careerProfile.sectionEmpty')}</p>
        )}
        <form onSubmit={add} className="flex flex-wrap items-center gap-2">
          <Input
            value={newEntry}
            maxLength={MAX_ENTRY_LENGTH}
            disabled={createMutation.isPending}
            onChange={(event) => setNewEntry(event.target.value)}
            placeholder={t(SECTION_COPY[kind].example)}
            aria-label={t('careerProfile.newEntry', { section: title })}
            className="min-w-0 flex-1 basis-48"
          />
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={createMutation.isPending || !newEntry.trim()}
            aria-label={t('careerProfile.addEntryTo', { section: title })}
          >
            <Plus className="mr-2 h-4 w-4" />
            {createMutation.isPending ? t('careerProfile.saving') : t('careerProfile.addEntry')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
