import { Fragment, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import { DEFAULT_REDIRECT } from '@/pages/auth/constants';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, accountEpoch } = useAuth();
  const location = useLocation();
  const [openedEpoch, setOpenedEpoch] = useState(accountEpoch);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  // Another account took over while this page was open. Its address can name
  // the previous person's resume or interview, so start over from the list.
  if (openedEpoch !== accountEpoch) {
    if (location.state?.accountEpoch !== accountEpoch) {
      return <Navigate to={DEFAULT_REDIRECT} replace state={{ accountEpoch }} />;
    }
    setOpenedEpoch(accountEpoch);
  }

  // The key rebuilds the page, so no state passes from one person to the next.
  return <Fragment key={accountEpoch}>{children}</Fragment>;
}
