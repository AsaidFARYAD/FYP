// Set a new password from the email link /reset-password?token=… (FR-1.6).
// A reset ends every existing session (D-19).
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { resetPassword } from '../../api/auth.js';
import { describeError } from '../../api/client.js';
import { validateReset } from '../../utils/validation.js';
import AuthShell from '../../components/layout/AuthShell.jsx';
import TextField from '../../components/ui/TextField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const token = params.get('token');
  const [values, setValues] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(token ? null : t('auth.reset.invalid'));
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validateReset(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await resetPassword(token, values.password);
      setDone(true);
    } catch (err) {
      const d = describeError(err);
      setFormError(t(d.status === 400 ? 'auth.reset.invalid' : d.key ?? 'auth.errors.server'));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthShell title={t('auth.reset.doneTitle')} subtitle={t('auth.reset.doneText')}>
        <Button to="/login" size="lg">{t('auth.login.submit')}</Button>
      </AuthShell>
    );
  }
  return (
    <AuthShell title={t('auth.reset.title')}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {formError && <Alert tone="error">{formError} <Link to="/forgot-password" className="font-semibold underline">{t('auth.reset.newLink')}</Link></Alert>}
        <TextField label={t('auth.fields.newPassword')} required type="password" autoComplete="new-password" value={values.password} onChange={set('password')} error={errors.password && t(errors.password)} hint={t('auth.fields.passwordHint')} />
        <TextField label={t('auth.fields.confirmPassword')} required type="password" autoComplete="new-password" value={values.confirm} onChange={set('confirm')} error={errors.confirm && t(errors.confirm)} />
        <Button type="submit" size="lg" disabled={busy || !token}>{busy ? t('auth.working') : t('auth.reset.submit')}</Button>
      </form>
    </AuthShell>
  );
}
