// "My service is not in the list" on the provider's profile form (D-82).
// The provider types the service; the administrators are told and add it, match it to a
// listed service, or reject it. Until then the provider is not found under that service.
//   request: the saved request from the server ({ name, status, note } or null)
//   open, name: what the form holds;  onChange({ open?, name? })
import { useTranslation } from 'react-i18next';
import TextField from '../ui/TextField.jsx';
import Badge from '../ui/Badge.jsx';
import Alert from '../ui/Alert.jsx';

export default function ServiceRequestField({ request, open, name, onChange, error }) {
  const { t } = useTranslation();
  const waiting = request?.status === 'pending';
  const errorText = error && (Array.isArray(error) ? t(...error) : t(error));

  return (
    <div className="flex flex-col gap-3 rounded-md border border-dashed border-line-strong p-4">
      <label className="flex cursor-pointer items-center gap-2.5 text-[15px] font-semibold text-ink">
        <input type="checkbox" className="size-4 accent-[var(--color-forest)]" checked={open}
          onChange={(e) => onChange({ open: e.target.checked })} />
        {t('providerProfile.request.toggle')}
      </label>

      {request?.status === 'rejected' && !open && (
        <Alert tone="error">{t('providerProfile.request.rejected', { name: request.name, note: request.note })}</Alert>
      )}

      {open && (
        <>
          <TextField label={t('providerProfile.request.name')} maxLength={60} value={name}
            placeholder={t('providerProfile.request.placeholder')}
            onChange={(e) => onChange({ name: e.target.value })} error={errorText}
            hint={t('providerProfile.request.hint')} />
          {waiting && name.trim() === request.name && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-stone">
              <Badge tone="busy">{t('providerProfile.request.waiting')}</Badge>
              {t('providerProfile.request.waitingText')}
            </p>
          )}
          {waiting && <p className="text-sm text-stone">{t('providerProfile.request.withdrawHint')}</p>}
        </>
      )}
    </div>
  );
}
