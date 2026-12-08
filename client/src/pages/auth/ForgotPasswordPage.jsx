// Ask for a password-reset link (FR-1.6). The reply is the same for any email, so the
// page never reveals whether an account exists.
import { useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { forgotPassword } from '../../api/auth.js';
import { describeError } from '../../api/client.js';
import { emailError } from '../../utils/validation.js';
import AuthShell from '../../components/layout/AuthShell.jsx';
import TextField from '../../components/ui/TextField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = emailError(email);
    setError(found);
    setFormError(null);
    if (found) return;
    setBusy(true);
    try { await forgotPassword(email.trim()); setSent(true); } catch (err) { setFormError(t(describeError(err).key ?? 'auth.errors.server')); } finally { setBusy(false); }
  };

  return (
    <AuthShell title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')}>
      {sent ? (
        <Alert tone="success">{t('auth.forgot.sent')}</Alert>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
          {formError && <Alert tone="error">{formError}</Alert>}
          <TextField label={t('auth.fields.email')} required ltr type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error && t(error)} />
          <Button type="submit" size="lg" disabled={busy}>{busy ? t('auth.working') : t('auth.forgot.submit')}</Button>
        </form>
      )}
      <Link to="/login" className="text-base font-semibold text-forest hover:underline">{t('auth.backToLogin')}</Link>
    </AuthShell>
  );
}
