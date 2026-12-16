/** Open-path / first-paint timing for ChatShell conversation switches. */

export type ChatOpenPathSample = Record<string, unknown>;

const DEBUG_PANEL_KEY = 'xiaok:web:developer_show_debug_panel';

function debugEnabled(): boolean {
  try {
    return localStorage.getItem(DEBUG_PANEL_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Always records via performance marks when available; console only with debug panel. */
export function recordChatOpenPathPerf(name: string, durationMs: number, sample?: ChatOpenPathSample): void {
  try {
    if (typeof performance !== 'undefined' && typeof performance.mark === 'function') {
      performance.mark(name, { detail: { durationMs, ...sample } });
    }
  } catch {
    // Older jsdom may reject mark options.
    try {
      performance.mark(name);
    } catch {
      // ignore
    }
  }
  if (!debugEnabled()) return;
  try {
    console.debug(`[chat-open-path] ${name}=${durationMs.toFixed?.(1) ?? durationMs}ms`, sample ?? {});
  } catch {
    // ignore
  }
}
