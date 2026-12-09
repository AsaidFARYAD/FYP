// Rule settings (AI-3, D-75) and the administrator action log (FR-9.6).
// The five matching weights of Equation 2.1 must add up to 1.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchSettings, saveSettings, fetchLogs } from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDateTime } from '../../utils/format.js';
import {
  WEIGHT_KEYS, SETTING_FIELDS, settingLimits, validateSettings, settingsToApi, weightsSum,
} from '../../utils/admin.js';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import TextField from '../../components/ui/TextField.jsx';
import Section from '../../components/ui/Section.jsx';
import {
  AdminHeader, AdminPage, Pager, adminErrorText,
} from '../../components/admin/AdminParts.jsx';

// Numbers from the API become strings for the inputs.
function toForm(s) {
  const form = { weights: Object.fromEntries(WEIGHT_KEYS.map((k) => [k, String(s.weights[k])])), confidenceThreshold: String(s.confidenceThreshold) };
  for (const f of SETTING_FIELDS) form[f] = String(s[f]);
  return form;
}

// refreshKey changes after each save, so the new log entry appears at once.
function ActionLog({ refreshKey }) {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const { status, data } = useLoad(() => fetchLogs(page), [page, refreshKey]);
  return (
    <Section title={t('admin.log.title')} text={t('admin.log.text')}>
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && data.logs.length === 0 && <p className="text-sm text-stone">{t('admin.log.none')}</p>}
      {status === 'ready' && (
        <ul className="flex flex-col divide-y divide-line">
          {data.logs.map((l) => (
            <li key={l.id} className="flex flex-col gap-0.5 py-2 text-sm">
              <p className="text-ink"><span dir="ltr" className="font-mono text-forest">{l.action}</span> · {l.admin}</p>
              {l.reason && <p className="text-stone">{l.reason}</p>}
              <p className="ltr-nums text-stone">{formatDateTime(l.at)}</p>
            </li>
          ))}
        </ul>
      )}
      {status === 'ready' && <Pager page={data.page} pageSize={data.pageSize} total={data.total} onChange={setPage} />}
    </Section>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const { status, data } = useLoad(fetchSettings, []);
  const [form, setForm] = useState(null);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saves, setSaves] = useState(0);

  useEffect(() => { if (data) setForm(toForm(data)); }, [data]);

  async function save(e) {
    e.preventDefault();
    const found = validateSettings(form);
    setErrors(found);
    setMessage(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    setError(null);
    try {
      setForm(toForm(await saveSettings(settingsToApi(form, reason))));
      setReason('');
      setSaves((n) => n + 1);
      setMessage(t('admin.settings.saved'));
    } catch (err) {
      setError(adminErrorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  const field = (name) => {
    const [min, max] = settingLimits(name);
    return (
      <TextField key={name} label={t(`admin.settings.fields.${name}`)} type="number" ltr min={min} max={max} step={1} value={form[name]}
        hint={t('admin.settings.range', { min, max })} error={errors[name] && t(errors[name])}
        onChange={(e) => setForm((f) => ({ ...f, [name]: e.target.value }))} />
    );
  };

  return (
    <AdminPage>
      <AdminHeader title={t('admin.settings.title')} text={t('admin.settings.text')} />
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {form && (
        <form noValidate onSubmit={save} className="flex flex-col gap-6">
          <Section title={t('admin.settings.weightsTitle')} text={t('admin.settings.weightsText')}>
            <div className="grid gap-3 sm:grid-cols-5">
              {WEIGHT_KEYS.map((k) => (
                <TextField key={k} label={t(`admin.settings.weights.${k}`)} type="number" ltr min={0} max={1} step={0.05} value={form.weights[k]}
                  error={errors[`weights.${k}`] && t(errors[`weights.${k}`])}
                  onChange={(e) => setForm((f) => ({ ...f, weights: { ...f.weights, [k]: e.target.value } }))} />
              ))}
            </div>
            <p className={`ltr-nums text-sm font-semibold ${Math.abs(weightsSum(form.weights) - 1) > 0.001 ? 'text-danger' : 'text-forest'}`}>
              {t('admin.settings.sum', { sum: weightsSum(form.weights) })}
            </p>
            {errors.weights && <Alert tone="error">{t(errors.weights)}</Alert>}
            <TextField label={t('admin.settings.fields.confidenceThreshold')} type="number" ltr min={0} max={1} step={0.05} className="max-w-60"
              value={form.confidenceThreshold} hint={t('admin.settings.thresholdHint')} error={errors.confidenceThreshold && t(errors.confidenceThreshold)}
              onChange={(e) => setForm((f) => ({ ...f, confidenceThreshold: e.target.value }))} />
          </Section>
          <Section title={t('admin.settings.rulesTitle')}>
            <div className="grid gap-4 sm:grid-cols-2">{SETTING_FIELDS.map(field)}</div>
          </Section>
          <TextField label={`${t('admin.reason')} ${t('admin.optional')}`} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
          {error && <Alert tone="error">{error}</Alert>}
          {message && <Alert tone="success">{message}</Alert>}
          <Button type="submit" size="lg" disabled={busy} className="self-start">{t('admin.settings.save')}</Button>
        </form>
      )}
      <ActionLog refreshKey={saves} />
    </AdminPage>
  );
}
