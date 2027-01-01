export const NATIVE_REDIRECT = 'com.deckverse.os://auth/callback';
export const isNativeApk = () => Boolean(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.());
const backHandlers = new Set();

function reportOAuthError(msg) {
  try { sessionStorage.setItem('dv_oauth_error', msg); } catch {}
  window.dispatchEvent(new CustomEvent('deckverse:oauth-error', { detail: msg }));
}

export function registerNativeBackHandler(fn) {
  if (typeof fn !== 'function') return () => {};
  backHandlers.add(fn);
  return () => backHandlers.delete(fn);
}

export async function openNativeOAuth(url) {
  try { sessionStorage.removeItem('dv_oauth_error'); } catch {}
  const Browser = window.Capacitor?.Plugins?.Browser;
  if (isNativeApk() && Browser?.open) {
    await Browser.open({ url, presentationStyle: 'fullscreen' });
  } else {
    window.location.assign(url);
  }
}

export function initNativeShell(supabase) {
  if (!isNativeApk()) return () => {};
  const { App, Browser, StatusBar } = window.Capacitor?.Plugins || {};
  StatusBar?.setBackgroundColor?.({ color: '#030305' }).catch(() => {});
  StatusBar?.setStyle?.({ style: 'DARK' }).catch(() => {});

  const handleAuthUrl = async (url) => {
    if (!url || !url.startsWith('com.deckverse.os://')) return;
    window.dispatchEvent(new CustomEvent('deckverse:oauth-info', { detail: 'Callback recebido no APK, validando sessão…' }));
    Browser?.close?.().catch(() => {});
    try {
      const parsed = new URL(url.replace('com.deckverse.os://', 'https://deckverse.local/'));
      const err = parsed.searchParams.get('error_description') || parsed.searchParams.get('error');
      if (err) {
        reportOAuthError(`Erro do provedor: ${decodeURIComponent(err.replace(/\+/g, ' '))}`);
        return;
      }
      const code = parsed.searchParams.get('code');
      if (code && supabase) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
        window.location.replace('/profile');
        return;
      }
      const h = new URLSearchParams(parsed.hash.replace(/^#/, ''));
      if (h.get('access_token') && h.get('refresh_token') && supabase) {
        const { error } = await supabase.auth.setSession({
          access_token: h.get('access_token'),
          refresh_token: h.get('refresh_token'),
        });
        if (error) throw error;
        window.location.replace('/profile');
        return;
      }
      reportOAuthError(`Callback recebido sem código/token: ${url.slice(0, 90)}`);
    } catch (e) {
      reportOAuthError(`Falha na sessão APK: ${e?.message || String(e)}`);
    }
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
