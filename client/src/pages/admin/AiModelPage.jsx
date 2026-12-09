// AI model retraining (FR-6.6, UC-16, D-73). Shows the stored training samples and the
// model versions, and retrains: the AI service trains on 80%, tests on 20%, and the
// new model is used only if it is more accurate than the active one.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchModelInfo, retrainModel } from '../../api/admin.js';
import { useLoad } from '../../hooks/useLoad.js';
import { formatDateTime } from '../../utils/format.js';
import { percent } from '../../utils/admin.js';
import Alert from '../../components/ui/Alert.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import Section from '../../components/ui/Section.jsx';
import { AdminHeader, AdminPage, adminErrorText } from '../../components/admin/AdminParts.jsx';

export default function AiModelPage() {
  const { t } = useTranslation();
  const { status, data, reload } = useLoad(fetchModelInfo, []);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function retrain() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await retrainModel());
      reload();
    } catch (err) {
      setError(err?.response?.status === 503 ? t('admin.model.aiDown') : adminErrorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPage>
      <AdminHeader title={t('admin.model.title')} text={t('admin.model.text')} />
      {status === 'loading' && <p className="text-stone">{t('auth.working')}</p>}
      {status === 'error' && <Alert tone="error">{t('auth.errors.network')}</Alert>}
      {status === 'ready' && (
        <>
          <Section title={t('admin.model.retrainTitle')} text={t('admin.model.retrainText')}>
            <p className="ltr-nums text-sm text-ink">
              {t('admin.model.samples', { count: data.samples.total })}
              {Object.entries(data.samples.bySource).map(([source, count]) => ` · ${t(`admin.model.source.${source}`)}: ${count}`).join('')}
            </p>
            <Alert tone="info">{t('admin.model.devSample')}</Alert>
            <Button icon="sparkle" className="self-start" disabled={busy || data.retraining} onClick={retrain}>
              {busy ? t('admin.model.training') : t('admin.model.retrain')}
            </Button>
            {error && <Alert tone="error">{error}</Alert>}
            {result && (
              <Alert tone={result.activated ? 'success' : 'info'}>
                <p className="font-semibold">{t(result.activated ? 'admin.model.activated' : 'admin.model.notBetter', { version: result.version })}</p>
                <p className="ltr-nums">
                  {t('admin.model.compare', {
                    newAcc: percent(result.metrics.accuracy),
                    oldAcc: result.previous ? percent(result.previous.metrics.accuracy) : '–',
                    count: result.metrics.sampleCount,
                  })}
                </p>
                {result.skippedLabels.length > 0 && <p>{t('admin.model.skipped', { names: result.skippedLabels.join(', ') })}</p>}
              </Alert>
            )}
          </Section>

          <Section title={t('admin.model.versions')} text={t('admin.model.targets')}>
            {data.versions.length === 0 ? <p className="text-sm text-stone">{t('admin.model.noVersions')}</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm [&_td]:whitespace-nowrap [&_td]:ps-4 [&_th]:whitespace-nowrap [&_th]:ps-4">
                  <thead>
                    <tr className="border-b border-line text-stone">
                      <th scope="col" className="py-2 text-start font-semibold">{t('admin.model.version')}</th>
                      <th scope="col" className="py-2 text-end font-semibold">{t('admin.model.accuracy')}</th>
                      <th scope="col" className="py-2 text-end font-semibold">{t('admin.model.macroF1')}</th>
                      <th scope="col" className="py-2 text-end font-semibold">{t('admin.model.top3')}</th>
                      <th scope="col" className="py-2 text-end font-semibold">{t('admin.model.sampleCount')}</th>
                      <th scope="col" className="py-2 text-end font-semibold">{t('admin.model.trainedAt')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.versions.map((v) => (
                      <tr key={v.version} className="border-b border-line last:border-0">
                        <th scope="row" className="py-2 text-start font-semibold text-ink">
                          <span dir="ltr">{v.version}</span> {v.isActive && <Badge tone="available">{t('admin.model.active')}</Badge>}
                        </th>
                        <td className="py-2 text-end"><span className="ltr-nums">{percent(v.accuracy)}</span></td>
                        <td className="py-2 text-end"><span className="ltr-nums">{v.macroF1 != null ? v.macroF1.toFixed(3) : '–'}</span></td>
                        <td className="py-2 text-end"><span className="ltr-nums">{percent(v.top3Accuracy)}</span></td>
                        <td className="py-2 text-end"><span className="ltr-nums">{v.sampleCount ?? '–'}</span></td>
                        <td className="py-2 text-end"><span className="ltr-nums">{formatDateTime(v.trainedAt)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      )}
    </AdminPage>
  );
}
