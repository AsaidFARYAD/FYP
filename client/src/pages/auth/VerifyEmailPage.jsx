// Opens from the email link /verify-email?token=… (FR-1.3, SDD Fig. 4.3).
// The token works once, so the request is shared if React runs the effect twice.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { resendVerification, verifyEmail } from '../../api/auth.js';
import { emailError } from '../../utils/validation.js';
import { useAuth } from '../../context/AuthContext.jsx';
import AuthShell from '../../components/layout/AuthShell.jsx';
import TextField from '../../components/ui/TextField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';

const requests = new Map(); // token -> promise

function ResendForm() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [state, setState] = useState('idle');
  const onSubmit = async (e) => {
    e.preventDefault();
    const found = emailError(email);
    setError(found);
    if (found) return;
    setState('sending');
    try { await resendVerification(email.trim()); setState('sent'); } catch { setState('error'); }
  };
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {state === 'sent' && <Alert tone="success">{t('auth.verify.resent')}</Alert>}
      {state === 'error' && <Alert tone="error">{t('auth.errors.server')}</Alert>}
      <TextField label={t('auth.fields.email')} required ltr type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error && t(error)} />
      <Button type="submit" variant="secondary" size="lg" disabled={state === 'sending'}>{t('auth.verify.resend')}</Button>
    </form>
  );
}

export default function VerifyEmailPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState(token ? 'checking' : 'invalid');
  const { isSignedIn, refreshUser } = useAuth();

  useEffect(() => {
    if (!token) return;
    if (!requests.has(token)) requests.set(token, verifyEmail(token));
    let cancelled = false;
    requests.get(token)
      .then(() => { if (!cancelled) { setStatus('verified'); refreshUser(); } })
      .catch(() => !cancelled && setStatus('invalid'));
    return () => { cancelled = true; };
  }, [token]); // refreshUser is left out on purpose: it changes on every render

  if (status === 'checking') {
    return <AuthShell title={t('auth.verify.checking')}><p aria-busy="true" className="text-stone">{t('auth.working')}</p></AuthShell>;
  }
  if (status === 'verified') {
    return (
      <AuthShell title={t('auth.verify.doneTitle')} subtitle={t('auth.verify.doneText')}>
        {isSignedIn ? <Button to="/" size="lg">{t('notFound.back')}</Button> : <Button to="/login" size="lg">{t('auth.login.submit')}</Button>}
      </AuthShell>
    );
  }
  return (
    <AuthShell title={t('auth.verify.invalidTitle')} subtitle={t('auth.verify.invalidText')}>
      <ResendForm />
    </AuthShell>
  );
}
