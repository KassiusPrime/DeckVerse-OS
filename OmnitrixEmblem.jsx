import React from 'react';

const PALETTES = {
  prototype:    { ring: '#e4e4e7', glow: '#22c55e', core: '#22c55e', bg: '#031a0d', label: 'Omnitrix Protótipo' },
  recalibrated: { ring: '#f4f4f5', glow: '#10b981', core: '#34d399', bg: '#021a14', label: 'Omnitrix Recalibrado' },
  ultimatrix:   { ring: '#d4d4d8', glow: '#16a34a', core: '#4ade80', bg: '#031a0d', label: 'SuperOmnitrix' },
  omniverse:    { ring: '#ffffff', glow: '#4ade80', core: '#22c55e', bg: '#031a0d', label: 'Omnitrix Definitivo' },
  biomnitrix:   { ring: '#d9f99d', glow: '#84cc16', core: '#a3e635', bg: '#101d04', label: 'Biomnitrix' },
  ben10k_og:    { ring: '#e4e4e7', glow: '#22c55e', core: '#16a34a', bg: '#031a0d', label: 'Omnitrix 10.000' },
  albedo:       { ring: '#fecaca', glow: '#ef4444', core: '#f87171', bg: '#260505', label: 'SuperOmnitrix (Albedo)' },
  ben23:        { ring: '#e0f2fe', glow: '#38bdf8', core: '#38bdf8', bg: '#041a2b', label: 'Hero Watch (Ben 23)' },
  mad_ben:      { ring: '#ffedd5', glow: '#f97316', core: '#fb923c', bg: '#260c03', label: 'Power Watch (Mad Ben)' },
  nemetrix:     { ring: '#fca5a5', glow: '#dc2626', core: '#ef4444', bg: '#260505', label: 'Nemetrix' },
};

export function getOmnitrixMeta(variant) {
  return PALETTES[variant] || PALETTES.prototype;
}

export default function OmnitrixEmblem({
  variant = 'prototype',
  size = 30,
  watermark = false,
  animated = true,
  className = '',
}) {
  const p = getOmnitrixMeta(variant);
  const isHex = variant === 'omniverse' || variant === 'biomnitrix';
  const isDual = variant === 'biomnitrix';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-label={p.label}
      className={className}
      style={{
        opacity: watermark ? 0.13 : 1,
        filter: watermark ? 'none' : `drop-shadow(0 0 10px ${p.glow}aa)`,
      }}
    >
      {/* Anel externo rotativo */}
      <g className={animated ? 'dv-omni-ring-spin' : ''}>
        {isHex ? (
          <polygon
            points="50,4 92,27 92,73 50,96 8,73 8,27"
            fill={p.bg}
            stroke={p.ring}
            strokeWidth="5"
            strokeDasharray="18 6"
          />
        ) : (
          <circle
            cx="50"
            cy="50"
            r="44"
            fill={p.bg}
            stroke={p.ring}
            strokeWidth="5"
            strokeDasharray="16 7"
          />
        )}
        <circle cx="50" cy="50" r="37" fill="#000000" stroke={p.glow} strokeWidth="1.5" strokeOpacity="0.6" />
      </g>

      {/* Ampulheta pulsante */}
      <g className={animated ? 'dv-omni-core-pulse' : ''}>
        <polygon points="22,22 78,22 50,50" fill={p.core} />
        <polygon points="22,78 78,78 50,50" fill={p.core} />
        {isDual && (
          <circle cx="50" cy="50" r="10" fill="#000000" stroke={p.ring} strokeWidth="3.5" />
        )}
      </g>
    </svg>
  );
}
