import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { errorText } from '@/lib/server-errors';
import { sessionService } from '@/services/session';
import { userService, type UpdateProfileRequest, type UserProfile } from '@/services/users';
import { optimizeAvatarFile } from '@/features/profile/avatar-utils';

const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

export function useProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useLanguage();
  // Loading must not depend on the language: a reload discards unsaved edits.
  const tRef = useRef(t);
  tRef.current = t;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isDeactivatingAccount, setIsDeactivatingAccount] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');

  const applyProfileToForm = useCallback((data: UserProfile) => {
    setFullName(data.fullName || '');
    setPhone(data.phone || '');
    setBio(data.bio || '');
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const data = await userService.getMe();
      setProfile(data);
      applyProfileToForm(data);
    } catch {
      toast({
        title: tRef.current('profile.loadErrorTitle'),
        description: tRef.current('profile.loadErrorDescription'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [applyProfileToForm, toast]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const hasChanges = useMemo(() => {
    if (!profile) {
      return false;
    }

    return (
      fullName !== (profile.fullName || '') ||
      phone !== (profile.phone || '') ||
      bio !== (profile.bio || '')
    );
  }, [bio, fullName, phone, profile]);

  const initials = useMemo(
    () =>
      fullName
        ? fullName
            .split(' ')
            .map((name) => name[0])
            .join('')
            .toUpperCase()
            .slice(0, 2)
        : (user?.email?.[0] || 'U').toUpperCase(),
    [fullName, user?.email]
  );

  const displayName = fullName || user?.email?.split('@')[0] || 'user';

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);

    try {
      const payload: UpdateProfileRequest = {};
      if (fullName !== (profile?.fullName || '')) payload.fullName = fullName;
      if (phone !== (profile?.phone || '')) payload.phone = phone;
      if (bio !== (profile?.bio || '')) payload.bio = bio;

      if (Object.keys(payload).length === 0) {
        toast({ title: t('profile.noChangesTitle'), description: t('profile.noChangesDescription') });
        return;
      }

      const updated = await userService.updateMe(payload);
      setProfile(updated);
      applyProfileToForm(updated);
      toast({ title: t('profile.updatedTitle'), description: t('profile.updatedDescription') });
    } catch (error) {
      toast({
        title: t('profile.saveErrorTitle'),
        description: errorText(error, t, 'profile.saveErrorDescription'),
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      toast({
        title: t('profile.invalidImageTitle'),
        description: t('profile.invalidImageDescription'),
        variant: 'destructive',
      });
      event.target.value = '';
      return;
    }

    const isAccountReplaced = sessionService.watchAccount();
    setIsUploadingAvatar(true);
    try {
      let fileToUpload = file;
      try {
        fileToUpload = await optimizeAvatarFile(file);
      } catch {
        fileToUpload = file;
      }

      if (isAccountReplaced()) return;

      if (fileToUpload.size > MAX_AVATAR_SIZE_BYTES) {
        toast({
          title: t('profile.imageTooLargeTitle'),
          description: t('profile.imageTooLargeDescription'),
          variant: 'destructive',
        });
        return;
      }

      const updated = await userService.uploadAvatar(fileToUpload);
      setProfile(updated);
      applyProfileToForm(updated);
      toast({
        title: t('profile.photoUpdatedTitle'),
        description: t('profile.photoUpdatedDescription'),
      });
    } catch (error) {
      toast({
        title: t('profile.photoErrorTitle'),
        description: errorText(error, t, 'profile.photoErrorDescription'),
        variant: 'destructive',
      });
    } finally {
      setIsUploadingAvatar(false);
      event.target.value = '';
    }
  };

  const handleCancelChanges = () => {
    if (!profile) return;
    applyProfileToForm(profile);
    toast({ title: t('profile.discardedTitle'), description: t('profile.discardedDescription') });
  };

  const handleRefreshProfile = async () => {
    setIsLoading(true);
    await loadProfile();
    toast({ title: t('profile.refreshedTitle'), description: t('profile.refreshedDescription') });
  };

  const handleDeactivateAccount = async () => {
    const isAccountReplaced = sessionService.watchAccount();
    setIsDeactivatingAccount(true);
    try {
      await userService.deactivateMe();
      if (isAccountReplaced()) return;
      logout();
      toast({
        title: t('profile.deactivatedTitle'),
        description: t('profile.deactivatedDescription'),
      });
      navigate('/auth');
    } catch (error) {
      toast({
        title: t('profile.deactivateErrorTitle'),
        description: errorText(error, t, 'profile.deactivateErrorDescription'),
        variant: 'destructive',
      });
    } finally {
      setIsDeactivatingAccount(false);
    }
  };

  const handleDeleteAccount = async () => {
    const isAccountReplaced = sessionService.watchAccount();
    setIsDeletingAccount(true);
    try {
      await userService.deleteMe();
      if (isAccountReplaced()) return;
      logout();
      toast({
        title: t('profile.deletedTitle'),
        description: t('profile.deletedDescription'),
      });
      navigate('/auth');
    } catch (error) {
      toast({
        title: t('profile.deleteErrorTitle'),
        description: errorText(error, t, 'profile.deleteErrorDescription'),
        variant: 'destructive',
      });
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return {
    user,
    profile,
    isLoading,
    isSaving,
    isUploadingAvatar,
    isDeactivatingAccount,
    isDeletingAccount,
    fullName,
    phone,
    bio,
    initials,
    displayName,
    hasChanges,
    fileInputRef,
    setFullName,
    setPhone,
    setBio,
    navigate,
    handleSave,
    handleAvatarUpload,
    handleCancelChanges,
    handleRefreshProfile,
    handleDeactivateAccount,
    handleDeleteAccount,
  };
}
