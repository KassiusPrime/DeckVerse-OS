export const NATIVE_REDIRECT = 'com.deckverse.os://auth/callback';
export const isNativeApk = () => Boolean(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.());
const backHandlers = new Set();

export function registerNativeBackHandler(fn) {
  if (typeof fn !== 'function') return () => {};
  backHandlers.add(fn);
  return () => backHandlers.delete(fn);
}

export async function openNativeOAuth(url) {
  const Browser = window.Capacitor?.Plugins?.Browser;
  if (isNativeApk() && Browser?.open) await Browser.open({ url, presentationStyle: 'fullscreen' });
  else window.location.assign(url);
}

export function initNativeShell(supabase) {
  if (!isNativeApk()) return () => {};
  const { App, Browser, StatusBar } = window.Capacitor?.Plugins || {};
  StatusBar?.setBackgroundColor?.({ color: '#030305' }).catch(() => {});
  StatusBar?.setStyle?.({ style: 'DARK' }).catch(() => {});

  const handleAuthUrl = async (url) => {
    if (!url || !url.startsWith('com.deckverse.os://auth/callback')) return;
    Browser?.close?.().catch(() => {});
    try {
      const parsed = new URL(url.replace('com.deckverse.os://', 'https://deckverse.local/'));
      if (parsed.searchParams.get('error')) { window.location.assign('/login'); return; }
      const code = parsed.searchParams.get('code');
      if (code && supabase) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
        window.location.replace('/profile');
        return;
      }
      const h = new URLSearchParams(parsed.hash.replace(/^#/, ''));
      if (h.get('access_token') && h.get('refresh_token') && supabase) {
        await supabase.auth.setSession({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token') });
        window.location.replace('/profile');
      }
    } catch (e) { console.warn('[DeckVerse APK] OAuth error:', e); window.location.assign('/login'); }
  };

  const urlSub = App?.addListener?.('appUrlOpen', ({ url }) => void handleAuthUrl(url));
  App?.getLaunchUrl?.().then((r) => r?.url && handleAuthUrl(r.url)).catch(() => {});
  const browserSub = Browser?.addListener?.('browserFinished', () => {
    window.dispatchEvent(new Event('deckverse:oauth-closed'));
    supabase?.auth?.getSession?.().then(({ data }) => {
      if (data?.session?.user && window.location.pathname === '/login') window.location.replace('/profile');
    }).catch(() => {});
  });
  const backSub = App?.addListener?.('backButton', () => {
    for (const fn of [...backHandlers].reverse()) { if (fn() === true) return; }
    if (window.location.pathname !== '/') window.history.back();
    else App?.exitApp?.();
  });
  return () => {
    urlSub?.then?.((h) => h.remove()).catch(() => {});
    browserSub?.then?.((h) => h.remove()).catch(() => {});
    backSub?.then?.((h) => h.remove()).catch(() => {});
  };
}
