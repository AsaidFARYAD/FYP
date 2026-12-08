// My account (FR-1.9, UC-03): edit details and home location, change password,
// deactivate. Email and role cannot be changed (D-31).
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import { describeError } from '../../api/client.js';
import { updateMe, changePassword, deactivateMe } from '../../api/users.js';
import { PHONE_REGEX, passwordError } from '../../utils/validation.js';
import TextField from '../../components/ui/TextField.jsx';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Section from '../../components/ui/Section.jsx';
import LocationPicker from '../../components/map/LocationPicker.jsx';

// Server field messages are in English; known cases get a translated message.
function errorText(t, err, fallbackKey = 'auth.errors.server') {
  const d = describeError(err);
  return t(d.key ?? fallbackKey);
}

function DetailsForm() {
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();
  const [values, setValues] = useState({ name: user.name, phone: user.phone, area: user.area });
  const [location, setLocation] = useState(user.location);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null); // { tone, text }
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  function validate() {
    const found = {};
    const name = values.name.trim();
    if (name.length < 3 || name.length > 60) found.name = t('auth.errors.nameLength');
    if (!PHONE_REGEX.test(values.phone.trim())) found.phone = t('auth.errors.phoneInvalid');
    if (!values.area.trim()) found.area = t('auth.errors.areaRequired');
    return found;
  }

  async function onSubmit(e) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    setResult(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const saved = await updateMe({
        name: values.name.trim(), phone: values.phone.trim(), area: values.area.trim(),
        ...(location && { location }),
      });
      updateUser(saved);
      setResult({ tone: 'success', text: t('account.saved') });
    } catch (err) {
      const d = describeError(err);
      if (d.status === 409) setErrors({ phone: t('auth.errors.phoneTaken') });
      else setResult({ tone: 'error', text: errorText(t, err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title={t('account.detailsTitle')} text={t('account.detailsText')}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {result && <Alert tone={result.tone}>{result.text}</Alert>}
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label={t('auth.fields.name')} required value={values.name} onChange={set('name')} error={errors.name} autoComplete="name" />
          <TextField label={t('auth.fields.email')} value={user.email} disabled ltr hint={t('account.emailFixed')} />
          <TextField label={t('auth.fields.phone')} required ltr value={values.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" />
          <TextField label={t('auth.fields.area')} required value={values.area} onChange={set('area')} error={errors.area} />
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-semibold text-ink">{t('account.homeLocation')}</p>
          <p className="text-sm text-stone">{t('account.homeLocationText')}</p>
          <LocationPicker value={location} onChange={setLocation} />
        </div>
        <Button type="submit" size="lg" disabled={busy} className="self-start">{busy ? t('auth.working') : t('account.save')}</Button>
      </form>
    </Section>
  );
}

function PasswordForm() {
  const { t } = useTranslation();
  const { updateUser } = useAuth();
  const empty = { current: '', next: '', confirm: '' };
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    const found = {};
    if (!values.current) found.current = 'auth.errors.passwordRequired';
    const weak = passwordError(values.next);
    if (weak) found.next = weak;
    else if (values.next !== values.confirm) found.confirm = 'auth.errors.passwordMismatch';
    setErrors(found);
    setResult(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const { token, user } = await changePassword(values.current, values.next);
      updateUser(user, token); // this device stays signed in; other devices are logged out
      setValues(empty);
      setResult({ tone: 'success', text: t('account.passwordChanged') });
    } catch (err) {
      const d = describeError(err);
      if (d.status === 400 && d.fields.currentPassword) setErrors({ current: 'account.wrongPassword' });
      else setResult({ tone: 'error', text: errorText(t, err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title={t('account.passwordTitle')} text={t('account.passwordText')}>
      <form noValidate onSubmit={onSubmit} className="flex max-w-md flex-col gap-5">
        {result && <Alert tone={result.tone}>{result.text}</Alert>}
        <TextField label={t('account.currentPassword')} required type="password" autoComplete="current-password" value={values.current} onChange={set('current')} error={errors.current && t(errors.current)} />
        <TextField label={t('auth.fields.newPassword')} required type="password" autoComplete="new-password" value={values.next} onChange={set('next')} error={errors.next && t(errors.next)} hint={t('auth.fields.passwordHint')} />
        <TextField label={t('auth.fields.confirmPassword')} required type="password" autoComplete="new-password" value={values.confirm} onChange={set('confirm')} error={errors.confirm && t(errors.confirm)} />
        <Button type="submit" disabled={busy} className="self-start">{busy ? t('auth.working') : t('account.changePassword')}</Button>
      </form>
    </Section>
  );
}

function DeactivateForm() {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!password) return setError(t('auth.errors.passwordRequired'));
    setBusy(true);
    setError(null);
    try {
      await deactivateMe(password);
      logout();
      window.location.replace('/'); // reload at the home page, as after logging out
    } catch (err) {
      const d = describeError(err);
      setError(d.status === 400 ? t('account.wrongPassword') : errorText(t, err));
      setBusy(false);
    }
  }

  return (
    <Section title={t('account.deactivateTitle')} text={t('account.deactivateText')} tone="danger">
      {!open ? (
        <Button variant="secondary" onClick={() => setOpen(true)} className="self-start !text-danger !ring-danger">{t('account.deactivate')}</Button>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex max-w-md flex-col gap-4">
          <TextField label={t('account.confirmWithPassword')} required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={error} />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="danger" disabled={busy}>{busy ? t('auth.working') : t('account.deactivateConfirm')}</Button>
            <Button variant="ghost" onClick={() => { setOpen(false); setPassword(''); setError(null); }}>{t('account.cancel')}</Button>
          </div>
        </form>
      )}
    </Section>
  );
}

export default function AccountPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-10 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-ink">{t('account.title')}</h1>
      <DetailsForm />
      <PasswordForm />
      <DeactivateForm />
    </div>
  );
}
