// Model retraining (FR-6.6, UC-16, D-51, D-52, D-73).
// Express reads the training samples and sends them to the AI service, which trains a
// new model (80/20), compares it with the active one and activates it only if it is
// better. Express then writes the modelVersions records; the AI service never touches
// MongoDB (D-3).
import { ModelVersion, TrainingSample, Category } from '../../models/index.js';
import { ApiError } from '../../utils/ApiError.js';
import { callAi } from '../matching/aiClient.js';
import { recordAdminAction } from '../audit/adminLog.service.js';

const RETRAIN_TIMEOUT_MS = 120_000;
let retraining = false; // one retraining at a time

// Version names are the UTC training time (AI service registry.new_version), e.g.
// v20261209-024624. Both records take their time from it, so a model trained earlier by
// the command (no record yet) shows when it was really trained. Unknown names: now.
export function versionTime(version) {
  const m = /^v(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})$/.exec(version ?? '');
  return m ? new Date(Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6])) : undefined;
}

const versionView = (v) => ({
  version: v.version, accuracy: v.accuracy ?? null, macroF1: v.macroF1 ?? null, top3Accuracy: v.top3Accuracy ?? null,
  sampleCount: v.sampleCount ?? null, isActive: Boolean(v.isActive), trainedAt: v.trainedAt,
});

// GET /api/admin/model: model versions (newest first) and the stored samples.
export async function getModelInfo() {
  const [versions, bySource, total] = await Promise.all([
    ModelVersion.find().sort({ trainedAt: -1 }).limit(20).lean(),
    TrainingSample.aggregate([{ $group: { _id: '$source', count: { $sum: 1 } } }]),
    TrainingSample.countDocuments(),
  ]);
  return {
    versions: versions.map(versionView),
    samples: { total, bySource: Object.fromEntries(bySource.map((r) => [r._id, r.count])) },
    retraining,
  };
}

// Training samples as { text, label }, where the label is the category name the
// model uses (D-53). Samples of inactive categories are left out.
async function samplesForTraining() {
  const active = await Category.find({ type: 'service', isActive: true }).select('name').lean();
  const nameOf = new Map(active.map((c) => [String(c._id), c.name]));
  const samples = await TrainingSample.find({ categoryId: { $in: active.map((c) => c._id) } })
    .select('text categoryId').lean();
  return samples.map((s) => ({ text: s.text, label: nameOf.get(String(s.categoryId)) }));
}

const metricsOf = (m) => ({
  accuracy: m.accuracy, macroF1: m.macroF1, top3Accuracy: m.top3Accuracy, sampleCount: m.sampleCount,
});

// POST /api/admin/model/retrain
export async function retrain(adminId) {
  if (retraining) throw ApiError.conflict('A retraining is already running. Please wait for it to finish.');
  retraining = true;
  try {
    const samples = await samplesForTraining();
    let result;
    try {
      result = await callAi('/retrain', { samples }, { timeoutMs: RETRAIN_TIMEOUT_MS });
    } catch (err) {
      console.error('Retraining failed:', err.message);
      throw ApiError.unavailable('The AI service could not retrain the model. Check that it is running and try again.');
    }

    // The previous active model may have been trained by the command (D-52) and have
    // no record yet: write it first, so the comparison can be shown.
    if (result.previous && !(await ModelVersion.exists({ version: result.previous.version }))) {
      await ModelVersion.create({
        version: result.previous.version, filePath: `${result.previous.version}.joblib`, ...metricsOf(result.previous.metrics),
        trainedAt: versionTime(result.previous.version),
      });
    }
    await ModelVersion.create({
      version: result.version, filePath: `${result.version}.joblib`, ...metricsOf(result.metrics), trainedBy: adminId,
      trainedAt: versionTime(result.version),
    });
    const activeVersion = result.activated ? result.version : result.previous?.version;
    if (activeVersion) {
      await ModelVersion.updateMany({ version: { $ne: activeVersion } }, { $set: { isActive: false } });
      await ModelVersion.updateOne({ version: activeVersion }, { $set: { isActive: true } });
    }

    await recordAdminAction({
      adminId, action: 'model.retrain', targetType: 'model',
      reason: `${result.version}: accuracy ${result.metrics.accuracy}, ${result.activated ? 'activated' : 'not better, kept ' + (result.previous?.version ?? 'none')}`,
    });
    return {
      version: result.version,
      metrics: metricsOf(result.metrics),
      activated: Boolean(result.activated),
      previous: result.previous ? { version: result.previous.version, metrics: metricsOf(result.previous.metrics) } : null,
      sentSamples: samples.length,
      skippedLabels: result.skippedLabels ?? [],
    };
  } finally {
    retraining = false;
  }
}
