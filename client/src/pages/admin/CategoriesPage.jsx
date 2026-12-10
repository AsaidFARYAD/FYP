// Category management (FR-9.4, USE-4, D-68). Categories are never deleted: they are
// deactivated, or merged into another category of the same type, which moves every
// job, provider, shop and training sample to it.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  fetchAdminCategories, createCategory, updateCategory, mergeCategory,
} from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import { reasonError } from '../../utils/admin.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import TextField from '../../components/ui/TextField.jsx';
import SelectField from '../../components/ui/SelectField.jsx';
import Section from '../../components/ui/Section.jsx';
import ServiceRequests from '../../components/admin/ServiceRequests.jsx';
import {
  AdminHeader, AdminPage, FilterButtons, adminErrorText,
} from '../../components/admin/AdminParts.jsx';

const TYPES = ['service', 'shop'];

// One category row: edit the names, switch active, or merge into another one.
function CategoryRow({ category, others, onChanged }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState(null); // null | 'edit' | 'merge'
  const [form, setForm] = useState({ name: category.name, nameUrdu: category.nameUrdu ?? '', targetId: '', reason: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const mergedInto = category.mergedInto && others.find((o) => o._id === category.mergedInto);

  async function run(action, okText) {
    setBusy(true);
    setError(null);
    try {
      await action();
      setMode(null);
      onChanged(okText);
    } catch (err) {
      setError(adminErrorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  function saveNames(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError(t('admin.categories.nameRequired'));
    return run(() => updateCategory(category._id, { name: form.name.trim(), nameUrdu: form.nameUrdu.trim() }), t('admin.categories.saved'));
  }

  function merge(e) {
    e.preventDefault();
    if (!form.targetId) return setError(t('admin.categories.chooseTarget'));
    const problem = reasonError(form.reason);
    if (problem) return setError(t(problem));
    const target = others.find((o) => o._id === form.targetId);
    return run(() => mergeCategory(category._id, form.targetId, form.reason.trim()),
      t('admin.categories.merged', { from: category.name, into: target.name }));
  }

  const active = others.filter((o) => o.isActive && o._id !== category._id && o.type === category.type);

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <p className="font-semibold text-ink">{category.name}</p>
          {category.nameUrdu && <p className="text-sm text-stone" dir="rtl" lang="ur">{category.nameUrdu}</p>}
          {mergedInto && <p className="text-sm text-stone">{t('admin.categories.mergedInto', { name: mergedInto.name })}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={category.isActive ? 'available' : 'neutral'}>{t(category.isActive ? 'admin.categories.active' : 'admin.categories.inactive')}</Badge>
          {!category.mergedInto && (
            <>
              <Button variant="ghost" onClick={() => setMode(mode === 'edit' ? null : 'edit')}>{t('admin.categories.edit')}</Button>
              <Button variant="ghost" disabled={busy}
                onClick={() => run(() => updateCategory(category._id, { isActive: !category.isActive }), t(category.isActive ? 'admin.categories.deactivated' : 'admin.categories.activated'))}>
                {t(category.isActive ? 'admin.categories.deactivate' : 'admin.categories.activate')}
              </Button>
              {category.isActive && <Button variant="ghost" onClick={() => setMode(mode === 'merge' ? null : 'merge')}>{t('admin.categories.merge')}</Button>}
            </>
          )}
        </div>
      </div>
      {mode === 'edit' && (
        <form noValidate onSubmit={saveNames} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <TextField label={t('admin.categories.name')} required maxLength={60} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <TextField label={t('admin.categories.nameUrdu')} maxLength={60} value={form.nameUrdu} onChange={(e) => setForm((f) => ({ ...f, nameUrdu: e.target.value }))} />
          <Button type="submit" size="lg" disabled={busy}>{t('catalogue.save')}</Button>
        </form>
      )}
      {mode === 'merge' && (
        <form noValidate onSubmit={merge} className="flex flex-col gap-3 rounded-md border border-line bg-sunken p-4">
          <p className="text-sm text-ink">{t('admin.categories.mergeText', { name: category.name })}</p>
          <SelectField label={t('admin.categories.mergeTarget')} value={form.targetId} onChange={(e) => setForm((f) => ({ ...f, targetId: e.target.value }))}>
            <option value="">{t('admin.categories.choose')}</option>
            {active.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
          </SelectField>
          <TextField label={t('admin.reason')} required maxLength={500} value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />
          <Button type="submit" variant="danger" disabled={busy} className="self-start">{t('admin.categories.mergeConfirm')}</Button>
        </form>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </li>
  );
}

export default function CategoriesPage() {
  const { t } = useTranslation();
  const [type, setType] = useState('service');
  const { status, data: categories, reload } = useLoad(() => fetchAdminCategories(), []);
  const [form, setForm] = useState({ name: '', nameUrdu: '' });
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  function changed(text) {
    setMessage(text);
    reload();
  }

  async function add(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError(t('admin.categories.nameRequired'));
    setBusy(true);
    setError(null);
    try {
      await createCategory({ name: form.name.trim(), nameUrdu: form.nameUrdu.trim() || undefined, type });
      setForm({ name: '', nameUrdu: '' });
      changed(t('admin.categories.added'));
    } catch (err) {
      setError(err?.response?.status === 409 ? t('admin.categories.exists') : adminErrorText(err, t));
    } finally {
      setBusy(false);
    }
    return undefined;
  }

  const shown = (categories ?? []).filter((c) => c.type === type);

  return (
    <AdminPage>
      <AdminHeader title={t('admin.categories.title')} text={t('admin.categories.text')} />
      {/* Services providers asked for (D-82), above the lists so the admin sees them first */}
      <ServiceRequests categories={categories} onCategoryAdded={reload} />
      <FilterButtons label={t('admin.categories.type')} value={type}
        options={TYPES.map((v) => ({ value: v, label: t(`admin.categories.types.${v}`) }))}
        onChange={(v) => { setType(v); setMessage(null); }} />
      <Section title={t('admin.categories.addTitle', { type: t(`admin.categories.types.${type}`) })}>
        <form noValidate onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <TextField label={t('admin.categories.name')} required maxLength={60} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          <TextField label={t('admin.categories.nameUrdu')} maxLength={60} value={form.nameUrdu} onChange={(e) => setForm((f) => ({ ...f, nameUrdu: e.target.value }))} />
          <Button type="submit" size="lg" disabled={busy}>{t('admin.categories.add')}</Button>
        </form>
        {error && <Alert tone="error">{error}</Alert>}
      </Section>
      {message && <Alert tone="success">{message}</Alert>}
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && (
        <ul className="flex flex-col gap-3">
          {shown.map((c) => <CategoryRow key={c._id} category={c} others={categories} onChanged={changed} />)}
        </ul>
      )}
    </AdminPage>
  );
}
