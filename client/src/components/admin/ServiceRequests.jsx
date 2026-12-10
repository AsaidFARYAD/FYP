// Services providers asked for that are not listed (D-82), at the top of the admin's
// Categories page. For each request the admin can:
//   add      create it as a new service (the name can be corrected, an Urdu name added)
//   existing it is already listed under another name: choose that service
//   reject   with a note that the provider sees
// The provider is told the result in the app and by email.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchServiceRequests, decideServiceRequest } from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import { reasonError } from '../../utils/admin.js';
import { formatDateTime } from '../../utils/format.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import TextField from '../ui/TextField.jsx';
import SelectField from '../ui/SelectField.jsx';
import Section from '../ui/Section.jsx';
import { adminErrorText } from './AdminParts.jsx';

function RequestRow({ request, services, onDecided }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState(null); // null | 'add' | 'existing' | 'reject'
  const [form, setForm] = useState({ name: request.requestedService, nameUrdu: '', categoryId: '', note: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    let body;
    if (mode === 'add') {
      const name = form.name.trim();
      if (name.length < 3 || name.length > 60) return setError(t('admin.serviceRequests.nameLength'));
      body = { decision: 'add', name, nameUrdu: form.nameUrdu.trim() || undefined };
    } else if (mode === 'existing') {
      if (!form.categoryId) return setError(t('admin.categories.chooseTarget'));
      body = { decision: 'existing', categoryId: form.categoryId };
    } else {
      const problem = reasonError(form.note);
      if (problem) return setError(t(problem));
      body = { decision: 'reject', note: form.note.trim() };
    }
    setBusy(true);
    setError(null);
    try {
      const result = await decideServiceRequest(request.profileId, body);
      const done = mode === 'reject'
        ? t('admin.serviceRequests.rejectedDone', { name: request.requestedService })
        : t('admin.serviceRequests.approvedDone', { name: result.category.name, provider: request.provider.name });
      onDecided(done, mode === 'add');
    } catch (err) {
      setError(err?.response?.status === 409 && mode === 'add' ? t('admin.categories.exists') : adminErrorText(err, t));
    } finally {
      setBusy(false);
    }
    return undefined;
  }

  const choose = (next) => { setMode(mode === next ? null : next); setError(null); };

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold text-ink">“{request.requestedService}”</p>
        <p className="text-sm text-stone">
          {t('admin.serviceRequests.from', { name: request.provider.name, area: request.provider.area || '—' })}
          {' · '}<span className="ltr-nums">{request.provider.phone}</span>
          {' · '}<span className="ltr-nums">{formatDateTime(request.requestedAt)}</span>
        </p>
        <p className="text-sm text-stone">
          {t('admin.serviceRequests.current')}: {request.currentServices.length ? request.currentServices.join(', ') : t('admin.serviceRequests.none')}
        </p>
        {request.skills.length > 0 && <p className="text-sm text-stone">{t('providerProfile.skills')}: {request.skills.join(', ')}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant={mode === 'add' ? 'primary' : 'secondary'} onClick={() => choose('add')}>{t('admin.serviceRequests.add')}</Button>
        <Button variant={mode === 'existing' ? 'primary' : 'secondary'} onClick={() => choose('existing')}>{t('admin.serviceRequests.existing')}</Button>
        <Button variant="ghost" onClick={() => choose('reject')}>{t('admin.serviceRequests.reject')}</Button>
      </div>
      {mode && (
        <form noValidate onSubmit={submit} className="flex flex-col gap-3 rounded-md border border-line bg-sunken p-4">
          {mode === 'add' && (
            <>
              <p className="text-sm text-ink">{t('admin.serviceRequests.addText')}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label={t('admin.categories.name')} required maxLength={60} value={form.name} onChange={set('name')} />
                <TextField label={t('admin.categories.nameUrdu')} maxLength={60} value={form.nameUrdu} onChange={set('nameUrdu')} />
              </div>
            </>
          )}
          {mode === 'existing' && (
            <SelectField label={t('admin.serviceRequests.existingLabel')} value={form.categoryId} onChange={set('categoryId')}>
              <option value="">{t('admin.categories.choose')}</option>
              {services.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </SelectField>
          )}
          {mode === 'reject' && (
            <TextField label={t('admin.serviceRequests.note')} required maxLength={500} value={form.note} onChange={set('note')}
              hint={t('admin.serviceRequests.noteHint')} />
          )}
          <Button type="submit" variant={mode === 'reject' ? 'danger' : 'primary'} disabled={busy} className="self-start">
            {t(`admin.serviceRequests.confirm.${mode}`)}
          </Button>
        </form>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </li>
  );
}

// categories: the admin's category list (to match a request to an active service).
// onCategoryAdded: reloads that list after a new service is created.
export default function ServiceRequests({ categories, onCategoryAdded }) {
  const { t } = useTranslation();
  const { status, data, reload } = useLoad(() => fetchServiceRequests(), []);
  const [message, setMessage] = useState(null);
  const services = (categories ?? []).filter((c) => c.type === 'service' && c.isActive);
  const requests = data?.requests ?? [];

  function decided(text, added) {
    setMessage(text);
    reload();
    if (added) onCategoryAdded();
  }

  return (
    <Section title={t('admin.serviceRequests.title', { count: requests.length })} text={t('admin.serviceRequests.text')}>
      {message && <Alert tone="success">{message}</Alert>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && requests.length === 0 && <p className="text-stone">{t('admin.serviceRequests.empty')}</p>}
      {requests.length > 0 && (
        <ul className="flex flex-col gap-3">
          {requests.map((r) => <RequestRow key={r.profileId} request={r} services={services} onDecided={decided} />)}
        </ul>
      )}
    </Section>
  );
}
