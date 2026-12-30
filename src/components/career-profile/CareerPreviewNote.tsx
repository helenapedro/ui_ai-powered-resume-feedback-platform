import { Link } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';

const linkClass = 'font-medium text-primary underline-offset-4 hover:underline';

interface CareerPreviewNoteProps {
  note: string;
  /** A resume needs at least one confirmed entry. */
  canCreateResume: boolean;
}

/** Under the live preview: what it shows, and where to go from there. */
export function CareerPreviewNote({ note, canCreateResume }: CareerPreviewNoteProps) {
  const { t } = useLanguage();
  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      <p>{note}</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <Link to="/career-profile" className={linkClass}>
          {t('careerInterview.previewEdit')}
        </Link>
        {canCreateResume ? (
          <Link to="/career-profile/resumes" className={linkClass}>
            {t('careerResumes.title')}
          </Link>
        ) : null}
      </p>
    </div>
  );
}
