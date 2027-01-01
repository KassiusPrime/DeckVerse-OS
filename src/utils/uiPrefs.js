import { useEffect, useState } from 'react';

const KEY = 'deckverse_ui_prefs_v2';
const EVENT = 'deckverse:ui-prefs';

export const UI_PRESETS = {
  zen:      { label: 'Zen',      desc: 'Minimalista — capa limpa e título',           cardLayout: 'docked',  gridColumns: '2', showSynopsis: false, showBadges: false, showPtAlias: false },
  dossier:  { label: 'Dossiê',   desc: 'Detalhado — dados acoplados abaixo da capa',  cardLayout: 'docked',  gridColumns: '2', showSynopsis: true,  showBadges: true,  showPtAlias: true  },
  showcase: { label: 'Showcase', desc: 'Extravagante — arte cheia com brilho neon',   cardLayout: 'overlay', gridColumns: '2', showSynopsis: true,  showBadges: true,  showPtAlias: true  },
  vitrine:  { label: 'Vitrine',  desc: 'Compacto — 3 colunas para visão rápida',      cardLayout: 'docked',  gridColumns: '3', showSynopsis: false, showBadges: false, showPtAlias: false },
};

export const DEFAULT_UI_PREFS = {
  preset: 'dossier',
  ...UI_PRESETS.dossier,
  autoHideNav: false,
  reduceMotion: false,
  hapticsEnabled: true,
  pinnedCollections: [],
};

export function getUiPrefs() {
  try {
    const raw = localStorage.getItem(KEY);
    return { ...DEFAULT_UI_PREFS, ...(raw ? JSON.parse(raw) : {}) };
  } catch { return { ...DEFAULT_UI_PREFS }; }
}

export function setUiPrefs(patch) {
  const next = { ...getUiPrefs(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    applyDomPrefs(next);
    if (typeof document !== 'undefined') document.documentElement.dataset.reduceMotion = next.reduceMotion ? 'true' : 'false';
    window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  } catch {}
  return next;
}

export function applyUiPreset(presetKey) {
  const p = UI_PRESETS[presetKey];
  if (!p) return getUiPrefs();
  const { label, desc, ...vals } = p;
  return setUiPrefs({ preset: presetKey, ...vals });
}

export function useUiPrefs() {
  const [prefs, setPrefs] = useState(getUiPrefs);
  useEffect(() => {
    const h = (e) => setPrefs(e.detail || getUiPrefs());
    window.addEventListener(EVENT, h);
    return () => window.removeEventListener(EVENT, h);
  }, []);
  return [prefs, setUiPrefs, applyUiPreset];
}

function applyDomPrefs(p) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.reduceMotion = p.reduceMotion ? 'true' : 'false';
}
applyDomPrefs(getUiPrefs());

if (typeof document !== 'undefined') document.documentElement.dataset.reduceMotion = getUiPrefs().reduceMotion ? 'true' : 'false';
