import React, { useEffect, useState } from 'react';

const REPO = 'KassiusPrime/DeckVerse-OS';
const CURRENT_VERSION = (import.meta.env.VITE_APP_VERSION || 'v1.0.0').replace(/^v/, '');
const DISMISS_KEY = 'deckverse_dismissed_release';

function isNewer(remote, local) {
  const r = String(remote || '').replace(/^v/, '').split('.').map(Number);
  const l = String(local || '').replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const a = r[i] || 0;
    const b = l[i] || 0;
    if (a > b) return true;
    if (a < b) return false;
  }
  return false;
}

export default function AppUpdateChecker() {
  const [release, setRelease] = useState(null);

  useEffect(() => {
    const isNativeApk = Boolean(window.Capacitor?.isNativePlatform?.());
    if (!isNativeApk) return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.tag_name) return;
        const apkAsset = (data.assets || []).find((a) => a.name?.endsWith('.apk'));
        const downloadUrl = apkAsset?.browser_download_url || data.html_url;
        if (!downloadUrl) return;
        const dismissed = localStorage.getItem(DISMISS_KEY);
        if (dismissed === data.tag_name) return;
        if (isNewer(data.tag_name, CURRENT_VERSION)) {
          setRelease({
            version: data.tag_name,
            notes: data.body || 'Nova versão do DeckVerse OS disponível.',
            url: downloadUrl,
          });
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer));

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  if (!release) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl border border-cyan-500/40 bg-[#0b101d] p-5 text-white shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">Atualização Disponível</p>
        <h2 className="mt-1 text-lg font-black">DeckVerse OS {release.version}</h2>
        <p className="mt-2 max-h-32 overflow-y-auto whitespace-pre-line text-sm text-slate-300">
          {release.notes}
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => {
              localStorage.setItem(DISMISS_KEY, release.version);
              setRelease(null);
            }}
            className="min-h-11 flex-1 rounded-xl border border-slate-700 px-3 text-sm font-bold text-slate-300 active:scale-95"
          >
            Depois
          </button>
          <a
            href={release.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-cyan-500 px-3 text-sm font-black text-slate-950 active:scale-95"
          >
            Atualizar agora
          </a>
        </div>
      </div>
    </div>
  );
}
