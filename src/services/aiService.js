import { runRuleBasedAssistant } from '../utils/assistant';

/**
 * Sends a passenger question to the optional server-side AI endpoint (/api/assistant)
 * when available, and automatically falls back to the deterministic rule-based assistant.
 */
export async function askJourneyAssistant(
  question,
  { buses, fromStopId, toStopId, nowMs = Date.now(), history = [] } = {}
) {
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
    // Endpoint unavailable (e.g., standard Vite dev or AI_ENABLED=false): fall back cleanly
  }

  return runRuleBasedAssistant(question, {
    buses,
    fromStopId,
    toStopId,
    nowMs,
  });
}

