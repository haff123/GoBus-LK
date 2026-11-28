import { runRuleBasedAssistant } from '../utils/assistant';

/**
 * Sends a passenger question to the optional server-side AI endpoint (/api/assistant)
 * only when explicitly enabled; otherwise uses the deterministic rule-based assistant
 * immediately without unnecessary failed network calls.
 */
export async function askJourneyAssistant(
  question,
  {
    buses,
    fromStopId,
    toStopId,
    nowMs = Date.now(),
    history = [],
    useExternalApi = import.meta.env?.VITE_ENABLE_ASSISTANT_API === 'true',
  } = {}
) {
  if (useExternalApi) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question,
          fromStopId,
          toStopId,
          history: history.slice(-4),
        }),
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        if (data && typeof data.text === 'string' && data.text.trim()) {
          return {
            ...data,
            mode: 'external-ai',
          };
        }
      }
    } catch {
      // Fall back cleanly to deterministic rule-based assistant
    }
  }

  return runRuleBasedAssistant(question, {
    buses,
    fromStopId,
    toStopId,
    nowMs,
  });
}
