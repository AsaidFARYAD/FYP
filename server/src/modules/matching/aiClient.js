// AIClient of Figure 4.10: calls the internal AI service (SDD 4.4.1, SI-2, CI-3).
// Every call sends the shared key and gives up after AI_TIMEOUT_MS (3 seconds,
// FR-6.7). Any failure (timeout, refused connection, error status, bad JSON) is
// thrown, so the caller can use its fallback. Retraining passes a longer time limit (D-73).
import { env } from '../../config/env.js';

export async function callAi(path, body, { timeoutMs = env.aiTimeoutMs } = {}) {
  const response = await fetch(`${env.aiServiceUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': env.aiServiceApiKey },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`AI service answered ${response.status}`);
  return response.json();
}
