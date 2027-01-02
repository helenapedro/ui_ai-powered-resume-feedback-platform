import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAddResumeVersionMutation, useCreateResumeMutation } from '@/features/resumes/queries';
import { errorText } from '@/lib/server-errors';
import { sessionService } from '@/services/session';
import { targetOpportunityService } from '@/services/target-opportunities';

const ACCEPTED_TYPES = ['application/pdf', 'application/x-pdf'];
const PDF_EXTENSION = '.pdf';
const MAX_FILE_SIZE = 10 * 1024 * 1024;

export function useUploadPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { t } = useLanguage();
  const resumeId = searchParams.get('resumeId');
  const targetOpportunityId = searchParams.get('targetOpportunityId');
  const isAddingVersion = !!resumeId;
  const isTargetedVersionUpload = Boolean(resumeId && targetOpportunityId);
  const createResumeMutation = useCreateResumeMutation();
  const addVersionMutation = useAddResumeVersionMutation(resumeId);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearProgressInterval = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearProgressInterval();
      setFile(null);
      setTitle('');
      setIsUploading(false);
      setProgress(0);
      setIsDragging(false);
    };
  }, [clearProgressInterval]);

  const validateAndSetFile = useCallback(
    (nextFile: File) => {
      const hasPdfExtension = nextFile.name.toLowerCase().endsWith(PDF_EXTENSION);
      const hasAcceptedType = ACCEPTED_TYPES.includes(nextFile.type);

      if (!hasPdfExtension || (nextFile.type && !hasAcceptedType)) {
        toast({
          variant: 'destructive',
          title: t('upload.invalidTypeTitle'),
          description: t('upload.invalidTypeDescription'),
        });
        return;
      }

      if (nextFile.size > MAX_FILE_SIZE) {
        toast({
          variant: 'destructive',
          title: t('upload.tooLargeTitle'),
          description: t('upload.tooLargeDescription'),
        });
        return;
      }

      setFile(nextFile);
    },
    [t, toast]
  );

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(false);

      const droppedFile = event.dataTransfer.files[0];
      if (droppedFile) {
        validateAndSetFile(droppedFile);
      }
    },
    [validateAndSetFile]
  );

  const handleDragOver = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(true);
    },
    []
  );

  const handleDragLeave = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(false);
    },
    []
  );

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFile = event.target.files?.[0];
      if (selectedFile) {
        validateAndSetFile(selectedFile);
      }
    },
    [validateAndSetFile]
  );

  const handleSubmit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      if (!file) {
        return;
      }

      const isAccountReplaced = sessionService.watchAccount();
      setIsUploading(true);
      setProgress(0);
      clearProgressInterval();

      let nextProgress = 0;
      progressIntervalRef.current = setInterval(() => {
        nextProgress = Math.min(nextProgress + 10, 90);
        setProgress(nextProgress);
      }, 200);

      try {
        if (isAddingVersion && resumeId) {
          const version = await addVersionMutation.mutateAsync(file);
          if (isAccountReplaced()) return;
          if (targetOpportunityId) {
            await targetOpportunityService.linkTargetedVersion(resumeId, targetOpportunityId, version.id);
          }
          toast({
            title: targetOpportunityId ? t('upload.targetedAddedTitle') : t('upload.versionAddedTitle'),
            description: targetOpportunityId
              ? t('upload.targetedAddedDescription')
              : t('upload.versionAddedDescription'),
          });
          navigate(`/resume/${resumeId}?versionId=${version.id}`);
        } else {
          const resume = await createResumeMutation.mutateAsync({ file, title: title || undefined });
          if (isAccountReplaced()) return;
          toast({
            title: t('upload.createdTitle'),
            description: t('upload.createdDescription'),
          });
          navigate(`/resume/${resume.id}`);
        }

        clearProgressInterval();
        setProgress(100);
        setTitle('');
        setFile(null);
        setIsDragging(false);
      } catch (error) {
        clearProgressInterval();
        toast({
          variant: 'destructive',
          title: t('upload.errorTitle'),
          description: errorText(error, t, 'upload.errorDescription'),
        });
      } finally {
        setIsUploading(false);
      }
    },
    [
      addVersionMutation,
      clearProgressInterval,
      createResumeMutation,
      file,
      isAddingVersion,
      targetOpportunityId,
      navigate,
      resumeId,
      t,
      title,
      toast,
    ]
  );

  return {
    file,
    title,
    isUploading,
    progress,
    isDragging,
    isAddingVersion,
    isTargetedVersionUpload,
    setTitle,
    clearFile: () => setFile(null),
    handleDrop,
    handleDragOver,
    handleDragLeave,
    handleFileChange,
    handleSubmit,
  };
}
