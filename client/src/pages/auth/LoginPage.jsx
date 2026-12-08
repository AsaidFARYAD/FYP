// Login by email or phone and password (FR-1.4, UC-02, SDD Fig. 4.11). On success the
// token is stored and the member's role page opens; a guard's "from" page wins.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { describeError } from '../../api/client.js';
import { homeForRole, validateLogin } from '../../utils/validation.js';
import AuthShell from '../../components/layout/AuthShell.jsx';
import TextField from '../../components/ui/TextField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';

const LOGIN_ERRORS = { 401: 'auth.errors.invalidLogin', 403: 'auth.errors.notActive', 423: 'auth.errors.locked' };

export default function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validateLogin(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const user = await login(values.identifier.trim(), values.password);
      navigate(location.state?.from ?? homeForRole(user.role), { replace: true });
    } catch (err) {
      const d = describeError(err);
      setFormError(t(LOGIN_ERRORS[d.status] ?? d.key ?? 'auth.errors.server'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t('auth.login.title')} subtitle={t('auth.login.subtitle')}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {formError && <Alert tone="error">{formError}</Alert>}
        <TextField label={t('auth.fields.identifier')} required ltr autoComplete="username" value={values.identifier} onChange={set('identifier')} error={errors.identifier && t(errors.identifier)} hint={t('auth.fields.identifierHint')} />
        <TextField label={t('auth.fields.password')} required type="password" autoComplete="current-password" value={values.password} onChange={set('password')} error={errors.password && t(errors.password)} />
        <Link to="/forgot-password" className="-mt-2 self-end text-sm font-semibold text-forest hover:underline">{t('auth.login.forgot')}</Link>
        <Button type="submit" size="lg" disabled={busy}>{busy ? t('auth.working') : t('auth.login.submit')}</Button>
      </form>
      <p className="text-base text-stone">
        {t('auth.login.noAccount')}{' '}
        <Link to="/register" className="font-semibold text-forest hover:underline">{t('nav.signup')}</Link>
      </p>
    </AuthShell>
  );
}
