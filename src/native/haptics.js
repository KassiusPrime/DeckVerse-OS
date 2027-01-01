import { getUiPrefs } from '../utils/uiPrefs.js';
export function triggerHaptic(kind = 'light') {
  try {
    if (!getUiPrefs().hapticsEnabled || typeof navigator?.vibrate !== 'function') return;
    navigator.vibrate({ light: 12, medium: 24, heavy: 40, success: [15, 40, 25], error: [35, 30, 35] }[kind] ?? 12);
  } catch {}
}
