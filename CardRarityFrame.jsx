import React from 'react';

const RARITY_STYLES = {
  R: { frame: 'border-slate-500/60 shadow-[0_8px_20px_rgba(15,23,42,0.35)]', badge: 'bg-slate-800/90 text-slate-200 border-slate-500/50', stars: '★' },
  SR: { frame: 'border-sky-400/75 shadow-[0_10px_24px_rgba(56,189,248,0.18)]', badge: 'bg-sky-950/90 text-sky-200 border-sky-400/50', stars: '★★' },
  SSR: { frame: 'border-purple-400/85 ring-1 ring-purple-400/25 shadow-[0_12px_28px_rgba(168,85,247,0.24)]', badge: 'bg-purple-950/90 text-purple-200 border-purple-400/60', stars: '★★★' },
  UR: { frame: 'border-amber-400 ring-1 ring-amber-300/35 shadow-[0_14px_32px_rgba(251,191,36,0.28)]', badge: 'bg-amber-950/90 text-amber-200 border-amber-400/70', stars: '★★★★' },
  LR: { frame: 'border-rose-500 ring-2 ring-amber-400/45 shadow-[0_16px_38px_rgba(244,63,94,0.32)]', badge: 'bg-gradient-to-r from-rose-950 via-red-900 to-amber-950 text-amber-200 border-rose-400/70', stars: '★★★★★' },
  MR: { frame: 'border-cyan-300 ring-2 ring-fuchsia-400/55 shadow-[0_18px_44px_rgba(34,211,238,0.30)]', badge: 'bg-gradient-to-r from-cyan-950 via-fuchsia-950 to-amber-950 text-cyan-100 border-cyan-300/70', stars: '✦★★★★★★' },
};

export function getRarityConfig(rarity = '') {
  const key = String(rarity || '').trim().toUpperCase();
  return RARITY_STYLES[key] || { frame: 'border-border', badge: 'bg-card text-foreground border-border', stars: '' };
}

export default function CardRarityFrame({ rarity, className = '', children }) {
  const cfg = getRarityConfig(rarity);
  return <div className={`relative overflow-hidden rounded-2xl border ${cfg.frame} ${className}`}>{children}</div>;
}
