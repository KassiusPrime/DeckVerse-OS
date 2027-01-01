import React, { useState } from 'react';
import { LayoutGrid, RefreshCw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { UI_PRESETS, useUiPrefs } from '../utils/uiPrefs';

export default function InterfaceStylePanel() {
  const [prefs, updatePrefs, applyPreset] = useUiPrefs();
  const [syncMsg, setSyncMsg] = useState('');

  const clearCatalogCache = () => {
    try {
      indexedDB.deleteDatabase('DeckVerseCatalogDB');
      setSyncMsg('Cache limpo! Recarregando catálogo atualizado…');
      setTimeout(() => window.location.reload(), 650);
    } catch {
      window.location.reload();
    }
  };

  const Toggle = ({ label, sub, checked, onChange }) => (
    <button type="button" onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5 text-left transition hover:border-primary/40">
      <div><div className="text-xs font-bold text-foreground">{label}</div>{sub && <div className="text-[11px] text-muted-foreground">{sub}</div>}</div>
      <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${checked ? 'bg-primary' : 'bg-muted'}`}>
        <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );

  return (
    <section className="mb-6 rounded-2xl border border-border bg-card/80 p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-[.14em] text-primary">
        <Sparkles className="h-4 w-4" /> Estilo & Visualização da Interface
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {Object.entries(UI_PRESETS).map(([key, item]) => {
          const active = prefs.preset === key;
          return (
            <button key={key} type="button" onClick={() => applyPreset(key)}
              className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${active ? 'border-primary bg-primary/12 shadow-[0_0_20px_rgba(0,240,255,.12)]' : 'border-border/70 bg-background/60 hover:border-primary/40'}`}>
              <span className="text-sm font-black text-foreground">{item.label}</span>
              <span className="mt-1 text-[11px] leading-snug text-muted-foreground">{item.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-border/70 bg-background/60 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-foreground"><SlidersHorizontal className="h-3.5 w-3.5 text-primary" /> Posição dos dados no card</div>
          <div className="grid grid-cols-2 gap-1.5">
            {[['docked', 'Abaixo da imagem'], ['overlay', 'Sobreposto']].map(([val, lbl]) => (
              <button key={val} type="button" onClick={() => updatePrefs({ cardLayout: val, preset: 'custom' })}
                className={`min-h-10 rounded-lg border px-2 text-xs font-bold transition ${prefs.cardLayout === val ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted-foreground'}`}>
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border/70 bg-background/60 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-foreground"><LayoutGrid className="h-3.5 w-3.5 text-primary" /> Colunas no celular</div>
          <div className="grid grid-cols-3 gap-1.5">
            {['1', '2', '3'].map((cols) => (
              <button key={cols} type="button" onClick={() => updatePrefs({ gridColumns: cols, preset: 'custom' })}
                className={`min-h-10 rounded-lg border text-xs font-black transition ${prefs.gridColumns === cols ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted-foreground'}`}>
                {cols} col.
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Toggle label="Exibir sinopse nos cards" sub="Mostra descrição curta abaixo do título" checked={prefs.showSynopsis} onChange={(v) => updatePrefs({ showSynopsis: v, preset: 'custom' })} />
        <Toggle label="Exibir contadores (pers./bosses/itens)" sub="Badges de volume em cada coleção" checked={prefs.showBadges} onChange={(v) => updatePrefs({ showBadges: v, preset: 'custom' })} />
        <Toggle label="Mostrar apelido PT-BR" sub="Exibe nome traduzido abaixo do nome em inglês" checked={prefs.showPtAlias} onChange={(v) => updatePrefs({ showPtAlias: v, preset: 'custom' })} />
        <Toggle label="Modo Performance" sub="Reduz animações pesadas no APK" checked={prefs.reduceMotion} onChange={(v) => updatePrefs({ reduceMotion: v })} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3.5">
        <div className="text-xs text-muted-foreground">{syncMsg || 'Atualizou capas ou coleções? Recarregue o catálogo sem sair da conta.'}</div>
        <button type="button" onClick={clearCatalogCache} className="flex min-h-10 items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3.5 text-xs font-black text-primary transition hover:bg-primary/20">
          <RefreshCw className="h-3.5 w-3.5" /> Sincronizar Catálogo
        </button>
      </div>
    </section>
  );
}
