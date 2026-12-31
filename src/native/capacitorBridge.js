export const NATIVE_REDIRECT = 'com.deckverse.os://auth/callback';
export const isNativeApk = () => Boolean(typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.());

export async function openNativeOAuth(url) {
  const Browser = window.Capacitor?.Plugins?.Browser;
  if (Browser?.open) {
    await Browser.open({ url, presentationStyle: 'popover' });
  } else {
    window.location.href = url;
  }
}

export function initNativeShell(supabase) {
  if (!isNativeApk()) return () => {};
  const { App, Browser, StatusBar } = window.Capacitor?.Plugins || {};

  StatusBar?.setBackgroundColor?.({ color: '#030305' }).catch(() => {});
  StatusBar?.setStyle?.({ style: 'DARK' }).catch(() => {});

  const handleAuthUrl = async (url) => {
    if (!url || !url.startsWith('com.deckverse.os://')) return;
    Browser?.close?.().catch(() => {});
    try {
      const parsed = new URL(url.replace('com.deckverse.os://', 'https://deckverse.local/'));
      const code = parsed.searchParams.get('code');
      if (code && supabase) {
        await supabase.auth.exchangeCodeForSession(code);
        window.location.replace('/profile');
        return;
      }
      const hash = new URLSearchParams(parsed.hash.replace(/^#/, ''));
      const access_token = hash.get('access_token');
      const refresh_token = hash.get('refresh_token');
      if (access_token && refresh_token && supabase) {
        await supabase.auth.setSession({ access_token, refresh_token });
        window.location.replace('/profile');
      }
    } catch (e) {
      console.warn('[DeckVerse APK] OAuth callback error:', e);
    }
  });

  const urlSub = App?.addListener?.('appUrlOpen', ({ url }) => handleAuthUrl(url));
  App?.getLaunchUrl?.().then((res) => res?.url && handleAuthUrl(res.url)).catch(() => {});

  const backSub = App?.addListener?.('backButton', ({ canGoBack }) => {
    if (canGoBack && window.location.pathname !== '/') {
      window.history.back();
    } else {
      App?.exitApp?.();
    }
  });

  return () => {
    urlSub?.then?.((h) => h.remove()).catch(() => {});
    backSub?.then?.((h) => h.remove()).catch(() => {});
  };
}
