// Verified badge request (FR-1.8, UC-03, SDD Figures 4.14 and 4.16).
// The provider sends both sides of the CNIC; the profile becomes Pending until the
// administrator decides (the admin queue comes in Increment 6). CNIC images are kept
// private: only administrators will ever see them (SEC-5).
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { describeError } from '../../api/client.js';
import { fetchMyProfile, requestVerification } from '../../api/providers.js';
import { IMAGE_ACCEPT, imageError, uploadErrorKey } from '../../utils/images.js';
import Button from '../../components/ui/Button.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Section from '../../components/ui/Section.jsx';

function FileInput({ label, file, onChange, error }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink">{label}<span className="ms-1 text-danger" aria-hidden="true">*</span></span>
      <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-line-strong bg-sunken px-4 text-center text-sm text-stone hover:border-forest">
        <span className="font-semibold text-forest">{file ? t('verification.changeFile') : t('verification.chooseFile')}</span>
        <span className="max-w-full truncate">{file ? file.name : t('images.rules')}</span>
        <input type="file" accept={IMAGE_ACCEPT} className="sr-only" aria-label={label} onChange={(e) => onChange(e.target.files[0] ?? null)} />
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

function UploadForm({ onSent }) {
  const { t } = useTranslation();
  const [front, setFront] = useState(null);
  const [back, setBack] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const found = {};
    if (!front) found.front = t('verification.needFront');
    else if (imageError(front)) found.front = t(imageError(front));
    if (!back) found.back = t('verification.needBack');
    else if (imageError(back)) found.back = t(imageError(back));
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      onSent(await requestVerification(front, back));
    } catch (err) {
      const d = describeError(err);
      setFormError(t(d.status === 409 ? 'verification.alreadySent' : uploadErrorKey(err)));
      setBusy(false);
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      {formError && <Alert tone="error">{formError}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FileInput label={t('verification.front')} file={front} onChange={setFront} error={errors.front} />
        <FileInput label={t('verification.back')} file={back} onChange={setBack} error={errors.back} />
      </div>
      <p className="text-sm text-stone">{t('verification.privacy')}</p>
      <Button type="submit" size="lg" disabled={busy} className="self-start">{busy ? t('images.uploading') : t('verification.submit')}</Button>
    </form>
  );
}

export default function VerificationPage() {
  const { t } = useTranslation();
  const [state, setState] = useState({ status: 'loading', profile: null });

  useEffect(() => {
    fetchMyProfile()
      .then((profile) => setState({ status: 'ready', profile }))
      .catch(() => setState({ status: 'error', profile: null }));
  }, []);

  const { status, profile } = state;
  const verification = profile?.verification;
  const canSend = verification && (verification.status === 'unverified' || verification.status === 'rejected');

  const onSent = (result) =>
    setState((s) => ({ ...s, profile: { ...s.profile, verification: { status: result.status, note: '' } } }));

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-10 lg:px-8">
      <h1 className="font-display text-4xl font-semibold text-ink">{t('verification.title')}</h1>
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}

      {status === 'ready' && !profile && (
        <Alert tone="info">
          {t('verification.needProfile')}{' '}
          <Link to="/provider/profile" className="font-semibold text-forest underline">{t('nav.profile')}</Link>
        </Alert>
      )}

      {verification && (
        <Section title={t(`verification.status.${verification.status}`)} text={t(`verification.explain.${verification.status}`)}>
          {verification.status === 'rejected' && verification.note && (
            <Alert tone="error">{t('verification.adminNote', { note: verification.note })}</Alert>
          )}
          {canSend && <UploadForm onSent={onSent} />}
        </Section>
      )}
    </div>
  );
}
