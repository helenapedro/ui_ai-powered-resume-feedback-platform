import { useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { formatDate } from '@/lib/dates';
import { BriefcaseBusiness, CheckCircle2, Circle, Loader2, Pencil, Plus, Target, Trash2, Upload, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  useCreateTargetOpportunityMutation,
  useCreateTargetedComparisonJobMutation,
  useCreateTargetedReviewJobMutation,
  useDeleteTargetOpportunityMutation,
  useLatestTargetedReviewJobQuery,
  useLatestTargetedReviewQuery,
  useLatestTargetedComparisonJobQuery,
  useLatestTargetedComparisonQuery,
  useTargetedVersionLinksQuery,
  useTargetOpportunitiesQuery,
  useUpdateTargetOpportunityMutation,
} from '@/features/target-opportunities/queries';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type {
  ResumeVersion,
  TargetOpportunity,
  TargetOpportunityType,
  TargetedComparisonDTO,
  TargetedVersionLink,
  TargetedReviewDTO,
  TargetedReviewJobStatus,
} from '@/types';

interface TargetOpportunitiesPanelProps {
  currentVersionId: string | null;
  resumeId: string;
  versions: ResumeVersion[];
}

const OPPORTUNITY_TYPES: TargetOpportunityType[] = [
  'JOB',
  'PUBLIC_EXAM',
  'SCHOLARSHIP',
  'INTERNSHIP',
  'PROMOTION',
  'CAREER_CHANGE',
  'OTHER',
];

type TargetFormError = 'description' | 'tooManyRequirements' | 'weakRequirement' | 'longRequirement';

const LABELS: Record<
  'en' | 'pt',
  {
    types: Record<TargetOpportunityType, string>;
    statuses: Record<TargetedReviewJobStatus, string>;
    errors: Record<TargetFormError, string>;
  }
> = {
  en: {
    types: {
      JOB: 'Job',
      PUBLIC_EXAM: 'Public exam',
      SCHOLARSHIP: 'Scholarship',
      INTERNSHIP: 'Internship',
      PROMOTION: 'Promotion',
      CAREER_CHANGE: 'Career change',
      OTHER: 'Other',
    },
    statuses: { PENDING: 'Pending', PROCESSING: 'Processing', DONE: 'Done', FAILED: 'Failed' },
    errors: {
      description: 'Description needs at least 80 characters with specific, varied opportunity context.',
      tooManyRequirements: 'Requirements can include at most 30 items.',
      weakRequirement: 'Each requirement should be specific enough to compare against the resume.',
      longRequirement: 'Each requirement must be 500 characters or fewer.',
    },
  },
  pt: {
    types: {
      JOB: 'Emprego',
      PUBLIC_EXAM: 'Concurso público',
      SCHOLARSHIP: 'Bolsa de estudo',
      INTERNSHIP: 'Estágio',
      PROMOTION: 'Promoção',
      CAREER_CHANGE: 'Mudança de carreira',
      OTHER: 'Outro',
    },
    statuses: { PENDING: 'Pendente', PROCESSING: 'Em processamento', DONE: 'Concluído', FAILED: 'Falhou' },
    errors: {
      description: 'A descrição precisa de pelo menos 80 caracteres, com detalhes específicos e variados sobre a oportunidade.',
      tooManyRequirements: 'Pode indicar no máximo 30 requisitos.',
      weakRequirement: 'Cada requisito deve ser específico o suficiente para ser comparado com o CV.',
      longRequirement: 'Cada requisito pode ter no máximo 500 caracteres.',
    },
  },
};

type WorkflowStepState = 'complete' | 'active' | 'pending' | 'failed';

interface WorkflowStep {
  label: string;
  state: WorkflowStepState;
}

const TARGET_LIMITS = {
  organization: 160,
  roleTitle: 160,
  descriptionMin: 80,
  descriptionMax: 8000,
  requirementsMaxItems: 30,
  requirementMax: 500,
  notes: 3000,
};

interface TargetFormValues {
  description: string;
  requirementsText: string;
}

function validateTargetText(value: string, minLength: number, minWords: number, minUniqueWords: number, minDistinctChars: number) {
  const normalized = value.trim().toLowerCase();
  const compact = normalized.replace(/[^\p{L}\p{N}]/gu, '');
  const words = normalized.match(/[\p{L}\p{N}][\p{L}\p{N}+#./-]*/gu) ?? [];
  const uniqueWords = new Set(words.filter((word) => word.length > 1)).size;
  const distinctChars = new Set(compact.split('')).size;
  const placeholders = ['test', 'teste', 'testing', 'asdf', 'qwerty', 'lorem ipsum', 'n/a', 'none', 'null', 'bbb', 'bbbb'];

  return (
    normalized.length >= minLength &&
    compact.length > 0 &&
    !/^([\p{L}\p{N}])\1{2,}$/u.test(compact) &&
    !placeholders.some((placeholder) => normalized === placeholder || normalized.includes(` ${placeholder} `)) &&
    words.length >= minWords &&
    uniqueWords >= minUniqueWords &&
    distinctChars >= minDistinctChars &&
    uniqueWords > Math.max(1, words.length / 4)
  );
}

function splitRequirements(requirementsText: string) {
  return requirementsText
    .split(/\r?\n/)
    .map((requirement) => requirement.trim())
    .filter(Boolean);
}

function validateTargetForm(values: TargetFormValues) {
  const errors: TargetFormError[] = [];
  const requirements = splitRequirements(values.requirementsText);

  if (!validateTargetText(values.description, TARGET_LIMITS.descriptionMin, 12, 8, 10)) {
    errors.push('description');
  }

  if (requirements.length > TARGET_LIMITS.requirementsMaxItems) {
    errors.push('tooManyRequirements');
  }

  const weakRequirement = requirements.find((requirement) =>
    !validateTargetText(requirement, 10, 3, 3, 5)
  );
  if (weakRequirement) {
    errors.push('weakRequirement');
  }

  if (requirements.some((requirement) => requirement.length > TARGET_LIMITS.requirementMax)) {
    errors.push('longRequirement');
  }

  return { errors, requirements, isValid: errors.length === 0 };
}

export function TargetOpportunitiesPanel({ currentVersionId, resumeId, versions }: TargetOpportunitiesPanelProps) {
  const { language } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState<TargetOpportunity | null>(null);
  const [formErrors, setFormErrors] = useState<TargetFormError[]>([]);
  const [sourceResumeVersionId, setSourceResumeVersionId] = useState(currentVersionId ?? '');
  const [opportunityType, setOpportunityType] = useState<TargetOpportunityType>('JOB');
  const [organization, setOrganization] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [notes, setNotes] = useState('');
  const opportunitiesQuery = useTargetOpportunitiesQuery(resumeId);
  const targetedVersionLinksQuery = useTargetedVersionLinksQuery(resumeId);
  const createMutation = useCreateTargetOpportunityMutation(resumeId);
  const updateMutation = useUpdateTargetOpportunityMutation(resumeId);
  const deleteMutation = useDeleteTargetOpportunityMutation(resumeId);

  const copy = language === 'pt'
    ? {
        title: 'Oportunidades',
        newTarget: 'Novo alvo',
        empty: 'Nenhuma oportunidade-alvo cadastrada.',
        createTitle: 'Adaptar para oportunidade',
        editTitle: 'Editar alvo',
        createDescription: 'Capture a vaga, edital ou contexto para orientar uma versão direcionada.',
        editDescription: 'Ajuste este alvo antes de iniciar a análise direcionada.',
        sourceVersion: 'Versão base',
        opportunityType: 'Tipo',
        organization: 'Organização',
        roleTitle: 'Cargo/título',
        description: 'Descrição',
        requirements: 'Requisitos',
        notes: 'Notas',
        cancel: 'Cancelar',
        save: 'Guardar',
        created: 'Oportunidade criada',
        updated: 'Oportunidade atualizada',
        deleted: 'Oportunidade apagada',
        createError: 'Não foi possível criar a oportunidade.',
        updateError: 'Não foi possível atualizar a oportunidade.',
        deleteError: 'Não foi possível apagar a oportunidade.',
        loading: 'A carregar oportunidades...',
        invalidTarget: 'Reveja os detalhes do alvo antes de continuar.',
        minLabel: 'mín.',
        requirementsUnit: 'requisitos',
        requirementLength: 'caracteres por requisito',
      }
    : {
        title: 'Targets',
        newTarget: 'New target',
        empty: 'No target opportunities yet.',
        createTitle: 'Adapt for opportunity',
        editTitle: 'Edit target',
        createDescription: 'Capture the vacancy, notice, or context that should guide a targeted version.',
        editDescription: 'Adjust this target before starting the targeted review.',
        sourceVersion: 'Source version',
        opportunityType: 'Type',
        organization: 'Organization',
        roleTitle: 'Role/title',
        description: 'Description',
        requirements: 'Requirements',
        notes: 'Notes',
        cancel: 'Cancel',
        save: 'Save',
        created: 'Target opportunity created',
        updated: 'Target opportunity updated',
        deleted: 'Target opportunity deleted',
        createError: 'Unable to create target opportunity.',
        updateError: 'Unable to update target opportunity.',
        deleteError: 'Unable to delete target opportunity.',
        loading: 'Loading target opportunities...',
        invalidTarget: 'Review the target details before continuing.',
        minLabel: 'min',
        requirementsUnit: 'items',
        requirementLength: 'chars per item',
      };

  const versionOptions = useMemo(
    () => [...versions].sort((a, b) => b.versionNumber - a.versionNumber),
    [versions]
  );

  function resetForm() {
    setSourceResumeVersionId(currentVersionId ?? '');
    setOpportunityType('JOB');
    setOrganization('');
    setRoleTitle('');
    setDescription('');
    setRequirementsText('');
    setNotes('');
    setEditingOpportunity(null);
    setFormErrors([]);
  }

  function openCreateDialog() {
    resetForm();
    setOpen(true);
  }

  function openEditDialog(opportunity: TargetOpportunity) {
    setEditingOpportunity(opportunity);
    setSourceResumeVersionId(opportunity.sourceResumeVersionId ?? currentVersionId ?? '');
    setOpportunityType(opportunity.opportunityType);
    setOrganization(opportunity.organization ?? '');
    setRoleTitle(opportunity.roleTitle ?? '');
    setDescription(opportunity.description);
    setRequirementsText(opportunity.requirements.join('\n'));
    setNotes(opportunity.notes ?? '');
    setFormErrors([]);
    setOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validation = validateTargetForm({ description, requirementsText });
    if (!validation.isValid) {
      setFormErrors(validation.errors);
      return;
    }

    const request = {
      sourceResumeVersionId: sourceResumeVersionId || null,
      opportunityType,
      organization: organization || null,
      roleTitle: roleTitle || null,
      description,
      requirements: validation.requirements,
      notes: notes || null,
    };

    try {
      if (editingOpportunity) {
        await updateMutation.mutateAsync({ opportunityId: editingOpportunity.id, request });
        toast({ title: copy.updated });
      } else {
        await createMutation.mutateAsync(request);
        toast({ title: copy.created });
      }
      resetForm();
      setOpen(false);
    } catch {
      toast({
        variant: 'destructive',
        title: editingOpportunity ? copy.updateError : copy.createError,
      });
    }
  }

  async function handleDelete(opportunityId: string) {
    try {
      await deleteMutation.mutateAsync(opportunityId);
      toast({ title: copy.deleted });
    } catch {
      toast({
        variant: 'destructive',
        title: copy.deleteError,
      });
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5" />
              {copy.title}
            </CardTitle>
            <Button size="sm" onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" />
              {copy.newTarget}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {opportunitiesQuery.isLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {copy.loading}
            </div>
          )}

          {!opportunitiesQuery.isLoading && !opportunitiesQuery.data?.length && (
            <p className="text-sm text-muted-foreground">{copy.empty}</p>
          )}

          {opportunitiesQuery.data?.map((opportunity) => (
            <TargetOpportunityItem
              key={opportunity.id}
              opportunity={opportunity}
              resumeId={resumeId}
              versions={versions}
              links={(targetedVersionLinksQuery.data ?? []).filter(
                (link) => link.targetOpportunityId === opportunity.id
              )}
              onEdit={openEditDialog}
              onDelete={handleDelete}
              onUploadTargetedVersion={(opportunityId) =>
                navigate(`/upload?resumeId=${resumeId}&targetOpportunityId=${opportunityId}`)
              }
              isDeleting={deleteMutation.isPending}
            />
          ))}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          resetForm();
        }
      }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <DialogHeader>
              <DialogTitle>{editingOpportunity ? copy.editTitle : copy.createTitle}</DialogTitle>
              <DialogDescription>{editingOpportunity ? copy.editDescription : copy.createDescription}</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="target-source-version">{copy.sourceVersion}</Label>
                <Select value={sourceResumeVersionId} onValueChange={setSourceResumeVersionId}>
                  <SelectTrigger id="target-source-version">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {versionOptions.map((version) => (
                      <SelectItem key={version.id} value={version.id}>
                        v{version.versionNumber} - {version.originalFilename}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="target-type">{copy.opportunityType}</Label>
                <Select value={opportunityType} onValueChange={(value) => setOpportunityType(value as TargetOpportunityType)}>
                  <SelectTrigger id="target-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OPPORTUNITY_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {LABELS[language].types[type]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="target-organization">{copy.organization}</Label>
                <Input
                  id="target-organization"
                  value={organization}
                  onChange={(event) => setOrganization(event.target.value)}
                  maxLength={TARGET_LIMITS.organization}
                />
                <p className="text-xs text-muted-foreground">{organization.length}/{TARGET_LIMITS.organization}</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="target-role">{copy.roleTitle}</Label>
                <Input
                  id="target-role"
                  value={roleTitle}
                  onChange={(event) => setRoleTitle(event.target.value)}
                  maxLength={TARGET_LIMITS.roleTitle}
                />
                <p className="text-xs text-muted-foreground">{roleTitle.length}/{TARGET_LIMITS.roleTitle}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="target-description">{copy.description}</Label>
              <Textarea
                id="target-description"
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="min-h-[140px]"
                maxLength={TARGET_LIMITS.descriptionMax}
              />
              <p className="text-xs text-muted-foreground">
                {description.length}/{TARGET_LIMITS.descriptionMax} · {copy.minLabel} {TARGET_LIMITS.descriptionMin}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="target-requirements">{copy.requirements}</Label>
              <Textarea
                id="target-requirements"
                value={requirementsText}
                onChange={(event) => setRequirementsText(event.target.value)}
                className="min-h-[110px]"
                maxLength={TARGET_LIMITS.requirementsMaxItems * TARGET_LIMITS.requirementMax}
              />
              <p className="text-xs text-muted-foreground">
                {splitRequirements(requirementsText).length}/{TARGET_LIMITS.requirementsMaxItems} {copy.requirementsUnit} · {TARGET_LIMITS.requirementMax} {copy.requirementLength}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="target-notes">{copy.notes}</Label>
              <Textarea
                id="target-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={TARGET_LIMITS.notes}
              />
              <p className="text-xs text-muted-foreground">{notes.length}/{TARGET_LIMITS.notes}</p>
            </div>

            {formErrors.length > 0 && (
              <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <p className="font-medium">{copy.invalidTarget}</p>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  {formErrors.map((error) => (
                    <li key={error}>{LABELS[language].errors[error]}</li>
                  ))}
                </ul>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {copy.cancel}
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {copy.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

function TargetOpportunityItem({
  opportunity,
  resumeId,
  versions,
  links,
  onEdit,
  onDelete,
  onUploadTargetedVersion,
  isDeleting,
}: {
  opportunity: TargetOpportunity;
  resumeId: string;
  versions: ResumeVersion[];
  links: TargetedVersionLink[];
  onEdit: (opportunity: TargetOpportunity) => void;
  onDelete: (opportunityId: string) => Promise<void>;
  onUploadTargetedVersion: (opportunityId: string) => void;
  isDeleting: boolean;
}) {
  const { language } = useLanguage();
  const { toast } = useToast();
  const jobQuery = useLatestTargetedReviewJobQuery(resumeId, opportunity.id);
  const latestReviewQuery = useLatestTargetedReviewQuery(
    resumeId,
    opportunity.id,
    jobQuery.data?.status === 'DONE'
  );
  const createJobMutation = useCreateTargetedReviewJobMutation(resumeId, opportunity.id);
  const sourceVersion = versions.find((version) => version.id === opportunity.sourceResumeVersionId);
  const linkedVersions = links
    .map((link) => versions.find((version) => version.id === link.targetedResumeVersionId))
    .filter((version): version is ResumeVersion => Boolean(version));
  const job = jobQuery.data ?? null;
  const review = latestReviewQuery.data ?? null;
  const targetValidation = validateTargetForm({
    description: opportunity.description,
    requirementsText: opportunity.requirements.join('\n'),
  });
  const canEdit = !job || job.status === 'FAILED';
  const canDelete = true;
  const hasTerminalJob = Boolean(job && job.status !== 'FAILED');

  const copy = language === 'pt'
    ? {
        fitScore: 'Aderência',
        matched: 'Requisitos cobertos',
        weak: 'Requisitos fracos',
        missing: 'Requisitos ausentes',
        changes: 'Mudanças recomendadas',
        positioning: 'Posicionamento',
        integrity: 'Alertas de integridade',
        started: 'Análise direcionada iniciada',
        startError: 'Não foi possível iniciar a análise direcionada',
        failed: 'Análise direcionada falhou.',
        queued: 'Análise direcionada na fila',
        complete: 'Análise direcionada concluída',
        start: 'Iniciar análise direcionada',
        retry: 'Tentar novamente',
        uploadTargetedVersion: 'Enviar versão direcionada',
        linkedVersions: 'Versões direcionadas',
        compareVersion: 'Comparar com alvo',
        comparisonQueued: 'Comparação na fila',
        comparisonComplete: 'Comparação concluída',
        comparisonStarted: 'Comparação iniciada',
        comparisonError: 'Não foi possível iniciar a comparação',
        alignmentScore: 'Aderência da versão',
        addressed: 'Requisitos melhorados',
        remaining: 'Edições restantes',
        completeTarget: 'Completar detalhes do alvo',
        needsBetterTarget: 'Adicione uma descrição real e requisitos específicos antes de iniciar a IA.',
        targetStep: 'Alvo',
        targetedVersionStep: 'Versão direcionada',
        reviewStep: 'Revisão',
        comparisonStep: 'Comparação',
        edit: 'Editar alvo',
        delete: 'Apagar alvo',
        deleteTitle: 'Apagar alvo?',
        deleteDescription: 'Isto remove o alvo e qualquer histórico de análise direcionada associado a ele.',
        cancel: 'Cancelar',
        noEvidence: 'Sem evidência específica.',
      }
    : {
        fitScore: 'Fit score',
        matched: 'Covered requirements',
        weak: 'Weak requirements',
        missing: 'Missing requirements',
        changes: 'Recommended changes',
        positioning: 'Positioning',
        integrity: 'Integrity warnings',
        started: 'Targeted review started',
        startError: 'Unable to start targeted review',
        failed: 'Targeted review failed.',
        queued: 'Targeted review queued',
        complete: 'Targeted review complete',
        start: 'Start targeted review',
        retry: 'Retry targeted review',
        uploadTargetedVersion: 'Upload targeted version',
        linkedVersions: 'Targeted versions',
        compareVersion: 'Compare with target',
        comparisonQueued: 'Comparison queued',
        comparisonComplete: 'Comparison complete',
        comparisonStarted: 'Comparison started',
        comparisonError: 'Unable to start comparison',
        alignmentScore: 'Version alignment',
        addressed: 'Improved requirements',
        remaining: 'Remaining edits',
        completeTarget: 'Complete target details',
        needsBetterTarget: 'Add a real description and specific requirements before starting AI.',
        targetStep: 'Target',
        targetedVersionStep: 'Targeted version',
        reviewStep: 'Review',
        comparisonStep: 'Comparison',
        edit: 'Edit target',
        delete: 'Delete target',
        deleteTitle: 'Delete target?',
        deleteDescription: 'This removes the target and any targeted review history attached to it.',
        cancel: 'Cancel',
        noEvidence: 'No specific evidence.',
      };

  async function handleStartReview() {
    try {
      await createJobMutation.mutateAsync();
      toast({ title: copy.started });
    } catch {
      toast({
        variant: 'destructive',
        title: copy.startError,
      });
    }
  }

  function reviewActionLabel() {
    if (job?.status === 'DONE') {
      return copy.complete;
    }
    if (job && job.status !== 'FAILED') {
      return copy.queued;
    }
    if (!targetValidation.isValid) {
      return copy.completeTarget;
    }
    return job?.status === 'FAILED' ? copy.retry : copy.start;
  }

  const reviewStepState = getJobStepState(job?.status, !targetValidation.isValid);
  const targetSteps: WorkflowStep[] = [
    { label: copy.targetStep, state: targetValidation.isValid ? 'complete' : 'active' },
    { label: copy.targetedVersionStep, state: linkedVersions.length > 0 ? 'complete' : 'pending' },
    { label: copy.reviewStep, state: reviewStepState },
    { label: copy.comparisonStep, state: linkedVersions.length > 0 ? 'active' : 'pending' },
  ];

  return (
    <div className="rounded-lg border bg-background p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {opportunity.roleTitle || opportunity.organization || LABELS[language].types[opportunity.opportunityType]}
          </p>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {opportunity.description}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {canEdit || canDelete ? (
            <>
              {canEdit && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  aria-label={copy.edit}
                  title={copy.edit}
                  onClick={() => onEdit(opportunity)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {canDelete && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      aria-label={copy.delete}
                      title={copy.delete}
                      disabled={isDeleting}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{copy.deleteTitle}</AlertDialogTitle>
                      <AlertDialogDescription>{copy.deleteDescription}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{copy.cancel}</AlertDialogCancel>
                      <AlertDialogAction onClick={() => void onDelete(opportunity.id)} disabled={isDeleting}>
                        {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {copy.delete}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </>
          ) : (
            <BriefcaseBusiness className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </div>

      <TargetWorkflowSteps steps={targetSteps} />

      {review && <TargetedReviewSummary review={review} labels={copy} />}

      {linkedVersions.length > 0 && (
        <div className="mt-3 rounded-md border bg-muted/30 p-2">
          <p className="text-xs font-semibold uppercase text-muted-foreground">{copy.linkedVersions}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {linkedVersions.map((version) => (
              <LinkedTargetedVersion
                key={version.id}
                labels={copy}
                opportunityId={opportunity.id}
                resumeId={resumeId}
                reviewStepState={reviewStepState}
                version={version}
              />
            ))}
          </div>
        </div>
      )}

      {!targetValidation.isValid && (
        <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
          {copy.needsBetterTarget}
        </p>
      )}

      {job?.status === 'FAILED' && (
        <p className="mt-3 text-sm text-destructive">
          {job.errorDetail || copy.failed}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{LABELS[language].types[opportunity.opportunityType]}</Badge>
        {sourceVersion && <Badge variant="outline">v{sourceVersion.versionNumber}</Badge>}
        {job && <Badge variant={job.status === 'FAILED' ? 'destructive' : 'outline'}>{LABELS[language].statuses[job.status]}</Badge>}
        <span className="text-xs text-muted-foreground">
          {formatDate(opportunity.createdAt, language)}
        </span>
      </div>

      <Button
        className="mt-3 w-full"
        size="sm"
        variant={hasTerminalJob ? 'outline' : 'default'}
        onClick={handleStartReview}
        disabled={createJobMutation.isPending || hasTerminalJob || !targetValidation.isValid}
      >
        {createJobMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {reviewActionLabel()}
      </Button>
      <Button
        className="mt-2 w-full"
        size="sm"
        variant="outline"
        onClick={() => onUploadTargetedVersion(opportunity.id)}
      >
        <Upload className="mr-2 h-4 w-4" />
        {copy.uploadTargetedVersion}
      </Button>
    </div>
  );
}

function getJobStepState(status: TargetedReviewJobStatus | undefined, blocked: boolean): WorkflowStepState {
  if (blocked) {
    return 'pending';
  }
  if (!status) {
    return 'active';
  }
  if (status === 'DONE') {
    return 'complete';
  }
  if (status === 'FAILED') {
    return 'failed';
  }
  return 'active';
}

function TargetWorkflowSteps({ steps, compact = false }: { steps: WorkflowStep[]; compact?: boolean }) {
  return (
    <ol className={`mt-3 grid grid-cols-4 gap-1 ${compact ? 'mb-2' : ''}`}>
      {steps.map((step) => (
        <li key={step.label} className="min-w-0">
          <div className="flex items-center gap-1.5">
            <StepIcon state={step.state} />
            <span className="truncate text-[11px] font-medium text-muted-foreground">{step.label}</span>
          </div>
          <div className={`mt-1 h-1 rounded-full ${stepBarClassName(step.state)}`} />
        </li>
      ))}
    </ol>
  );
}

function StepIcon({ state }: { state: WorkflowStepState }) {
  if (state === 'complete') {
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />;
  }
  if (state === 'failed') {
    return <XCircle className="h-3.5 w-3.5 shrink-0 text-destructive" />;
  }
  return <Circle className={`h-3.5 w-3.5 shrink-0 ${state === 'active' ? 'fill-primary text-primary' : 'text-muted-foreground/60'}`} />;
}

function stepBarClassName(state: WorkflowStepState) {
  if (state === 'complete') {
    return 'bg-emerald-500';
  }
  if (state === 'active') {
    return 'bg-primary';
  }
  if (state === 'failed') {
    return 'bg-destructive';
  }
  return 'bg-muted';
}

function LinkedTargetedVersion({
  labels,
  opportunityId,
  resumeId,
  reviewStepState,
  version,
}: {
  labels: {
    compareVersion: string;
    comparisonQueued: string;
    comparisonComplete: string;
    comparisonStarted: string;
    comparisonError: string;
    failed: string;
    alignmentScore: string;
    addressed: string;
    remaining: string;
    targetStep: string;
    targetedVersionStep: string;
    reviewStep: string;
    comparisonStep: string;
  };
  opportunityId: string;
  resumeId: string;
  reviewStepState: WorkflowStepState;
  version: ResumeVersion;
}) {
  const { language } = useLanguage();
  const { toast } = useToast();
  const jobQuery = useLatestTargetedComparisonJobQuery(resumeId, opportunityId, version.id);
  const comparisonQuery = useLatestTargetedComparisonQuery(
    resumeId,
    opportunityId,
    version.id,
    jobQuery.data?.status === 'DONE'
  );
  const createMutation = useCreateTargetedComparisonJobMutation(resumeId, opportunityId, version.id);
  const job = jobQuery.data ?? null;
  const comparison = comparisonQuery.data ?? null;
  const hasTerminalJob = Boolean(job && job.status !== 'FAILED');

  async function handleCompare() {
    try {
      await createMutation.mutateAsync();
      toast({ title: labels.comparisonStarted });
    } catch {
      toast({ variant: 'destructive', title: labels.comparisonError });
    }
  }

  function comparisonActionLabel() {
    if (job?.status === 'DONE') {
      return labels.comparisonComplete;
    }
    if (job && job.status !== 'FAILED') {
      return labels.comparisonQueued;
    }
    return labels.compareVersion;
  }

  const versionSteps: WorkflowStep[] = [
    { label: labels.targetStep, state: 'complete' },
    { label: labels.targetedVersionStep, state: 'complete' },
    { label: labels.reviewStep, state: reviewStepState },
    { label: labels.comparisonStep, state: getJobStepState(job?.status, false) },
  ];

  return (
    <div className="w-full rounded-md border bg-background p-2">
      <TargetWorkflowSteps steps={versionSteps} compact />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="outline">v{version.versionNumber}</Badge>
        {job && <Badge variant={job.status === 'FAILED' ? 'destructive' : 'secondary'}>{LABELS[language].statuses[job.status]}</Badge>}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCompare}
          disabled={createMutation.isPending || hasTerminalJob}
        >
          {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {comparisonActionLabel()}
        </Button>
      </div>
      {job?.status === 'FAILED' && (
        <p className="mt-2 text-xs text-destructive">{job.errorDetail || labels.failed}</p>
      )}
      {comparison && <TargetedComparisonSummary comparison={comparison} labels={labels} />}
    </div>
  );
}

function TargetedComparisonSummary({
  comparison,
  labels,
}: {
  comparison: TargetedComparisonDTO;
  labels: {
    alignmentScore: string;
    addressed: string;
    remaining: string;
  };
}) {
  return (
    <div className="mt-2 space-y-2 border-t pt-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium">{labels.alignmentScore}</p>
        <Badge>{comparison.alignmentScore ?? 'N/A'}</Badge>
      </div>
      <p className="text-xs text-muted-foreground">{comparison.summary}</p>
      <TargetedReviewSection title={labels.addressed} items={comparison.addressedRequirements.map((item) => (
        <span>
          <span className="font-medium">{item.requirement}</span>
          <span className="text-muted-foreground"> - {item.evidence.join('; ')}</span>
        </span>
      ))} />
      <TargetedReviewSection title={labels.remaining} items={comparison.remainingChanges.map((item) => (
        <span>
          <span className="font-medium">{item.section}</span>
          <span className="text-muted-foreground"> - {item.change}</span>
        </span>
      ))} />
    </div>
  );
}

function TargetedReviewSummary({
  review,
  labels,
}: {
  review: TargetedReviewDTO;
  labels: {
    fitScore: string;
    matched: string;
    weak: string;
    missing: string;
    changes: string;
    positioning: string;
    integrity: string;
    noEvidence: string;
  };
}) {
  return (
    <div className="mt-3 space-y-3 rounded-md border bg-muted/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">{labels.fitScore}</p>
        <Badge>{review.fitScore ?? 'N/A'}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">{review.summary}</p>

      <TargetedReviewSection title={labels.matched} items={review.matchedRequirements.map((item) => (
        <span>
          <span className="font-medium">{item.requirement}</span>
          <span className="text-muted-foreground"> - {item.evidence.length ? item.evidence.join('; ') : labels.noEvidence}</span>
        </span>
      ))} />

      <TargetedReviewSection title={labels.weak} items={review.weakRequirements.map((item) => (
        <span>
          <span className="font-medium">{item.requirement}</span>
          <span className="text-muted-foreground"> - {item.recommendedFix || item.currentEvidence || labels.noEvidence}</span>
        </span>
      ))} />

      <TargetedReviewSection title={labels.missing} items={review.missingRequirements.map((item) => (
        <span>
          <span className="font-medium">{item.requirement}</span>
          <span className="text-muted-foreground"> - {item.candidateAction}</span>
        </span>
      ))} />

      <TargetedReviewSection title={labels.changes} items={review.recommendedChanges.map((item) => (
        <span>
          <span className="font-medium">{item.section}</span>
          <span className="text-muted-foreground"> - {item.change}</span>
        </span>
      ))} />

      <TargetedReviewSection title={labels.positioning} items={review.positioningAdvice} />
      <TargetedReviewSection title={labels.integrity} items={review.integrityWarnings} />
    </div>
  );
}

function TargetedReviewSection({ title, items }: { title: string; items: ReactNode[] }) {
  if (!items.length) {
    return null;
  }

  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase text-muted-foreground">{title}</p>
      <ul className="space-y-1 text-sm">
        {items.slice(0, 3).map((item, index) => (
          <li key={index} className="leading-snug">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
