// Registration as User, Service Provider or Shop Owner (FR-1.1, FR-1.2, UC-01).
// Admin is never offered (SEC-8). After sign-up a verification email is sent (FR-1.3);
// login is allowed before verifying (D-21).
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { register, resendVerification } from '../../api/auth.js';
import { describeError } from '../../api/client.js';
import { REGISTERABLE_ROLES, validateRegister } from '../../utils/validation.js';
import AuthShell from '../../components/layout/AuthShell.jsx';
import TextField from '../../components/ui/TextField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Icon from '../../components/ui/Icon.jsx';

const ROLE_ICONS = { user: 'user', provider: 'wrench', shop_owner: 'store' };

function RoleChoice({ value, onChange, error }) {
  const { t } = useTranslation();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm font-semibold text-ink">
        {t('auth.fields.role')}<span className="ms-1 text-danger" aria-hidden="true">*</span>
      </legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {REGISTERABLE_ROLES.map((role) => {
          const selected = value === role;
          return (
            <label key={role} className={`flex cursor-pointer flex-col gap-1.5 rounded-md border p-3.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-saffron ${selected ? 'border-forest bg-forest-tint' : 'border-line-strong bg-card hover:border-forest'}`}>
              <input type="radio" name="role" value={role} checked={selected} onChange={() => onChange(role)} className="sr-only" />
              <span className={`flex items-center gap-2 text-base font-semibold ${selected ? 'text-forest' : 'text-ink'}`}>
                <Icon name={ROLE_ICONS[role]} size={20} />{t(`auth.roles.${role}`)}
              </span>
              <span className="text-sm leading-snug text-stone">{t(`auth.roles.${role}Text`)}</span>
            </label>
          );
        })}
      </div>
      {error && <p className="flex items-center gap-1.5 text-sm text-danger"><Icon name="alert" size={16} />{error}</p>}
    </fieldset>
  );
}

function CheckEmail({ email }) {
  const { t } = useTranslation();
  const [state, setState] = useState('idle');
  const resend = async () => {
    setState('sending');
    try { await resendVerification(email); setState('sent'); } catch { setState('error'); }
  };
  return (
    <AuthShell title={t('auth.register.doneTitle')} subtitle={t('auth.register.doneText', { email })}>
      <Alert tone="info">{t('auth.register.doneHint')}</Alert>
      {state === 'sent' && <Alert tone="success">{t('auth.verify.resent')}</Alert>}
      {state === 'error' && <Alert tone="error">{t('auth.errors.server')}</Alert>}
      <div className="flex flex-wrap gap-3">
        <Button to="/login" size="lg">{t('auth.login.submit')}</Button>
        <Button variant="secondary" size="lg" onClick={resend} disabled={state === 'sending'}>{t('auth.verify.resend')}</Button>
      </div>
    </AuthShell>
  );
}

export default function RegisterPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const initialRole = REGISTERABLE_ROLES.includes(params.get('role')) ? params.get('role') : 'user';
  const [values, setValues] = useState({ role: initialRole, name: '', email: '', phone: '', password: '', area: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [doneEmail, setDoneEmail] = useState(null);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));
  const err = (field) => errors[field] && (errors[field].startsWith('auth.') ? t(errors[field]) : errors[field]);

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validateRegister(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    const data = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, k === 'password' ? v : v.trim()]));
    try {
      await register(data);
      setDoneEmail(data.email);
    } catch (error) {
      const d = describeError(error);
      if (d.status === 409) {
        setErrors({
          ...(d.fields.email && { email: 'auth.errors.emailTaken' }),
          ...(d.fields.phone && { phone: 'auth.errors.phoneTaken' }),
        });
      } else if (d.status === 400 && Object.keys(d.fields).length) {
        setErrors(d.fields); // server wording (English); the client checks above catch the usual cases
      } else {
        setFormError(t(d.key ?? 'auth.errors.server'));
      }
    } finally {
      setBusy(false);
    }
  };

  if (doneEmail) return <CheckEmail email={doneEmail} />;

  return (
    <AuthShell title={t('auth.register.title')} subtitle={t('auth.register.subtitle')} wide>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {formError && <Alert tone="error">{formError}</Alert>}
        <RoleChoice value={values.role} onChange={(role) => setValues((v) => ({ ...v, role }))} error={err('role')} />
        <TextField label={t('auth.fields.name')} required autoComplete="name" value={values.name} onChange={set('name')} error={err('name')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label={t('auth.fields.email')} required ltr type="email" autoComplete="email" value={values.email} onChange={set('email')} error={err('email')} />
          <TextField label={t('auth.fields.phone')} required ltr type="tel" inputMode="numeric" autoComplete="tel" placeholder="03XXXXXXXXX" value={values.phone} onChange={set('phone')} error={err('phone')} />
        </div>
        <TextField label={t('auth.fields.password')} required type="password" autoComplete="new-password" value={values.password} onChange={set('password')} error={err('password')} hint={t('auth.fields.passwordHint')} />
        <TextField label={t('auth.fields.area')} required autoComplete="address-level2" placeholder={t('search.areaPlaceholder')} value={values.area} onChange={set('area')} error={err('area')} />
        <Button type="submit" size="lg" disabled={busy}>{busy ? t('auth.working') : t('auth.register.submit')}</Button>
      </form>
      <p className="text-base text-stone">
        {t('auth.register.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-forest hover:underline">{t('nav.login')}</Link>
      </p>
    </AuthShell>
  );
}
