// Role guard for pages (FR-1.5 on the client; the server enforces it too, SEC-4).
// Guests are sent to log in and come back afterwards; other roles see "not allowed".
import { Navigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';

export default function RequireRole({ roles, children }) {
  const { status, isSignedIn, role } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();

  if (status === 'checking') return <p className="px-5 py-24 text-center text-stone" aria-busy="true">{t('auth.checking')}</p>;
  if (!isSignedIn) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(role)) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-4 px-5 py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">{t('auth.forbiddenTitle')}</h1>
        <p className="text-base text-stone">{t('auth.forbiddenText')}</p>
        <Button variant="secondary" to="/">{t('notFound.back')}</Button>
      </section>
    );
  }
  return children;
}
