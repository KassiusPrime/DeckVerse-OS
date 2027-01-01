import React from 'react';
import { Globe, Sparkles, Check } from 'lucide-react';
import { CONTINENT_LANGUAGES, detectDeviceLanguage, useI18n } from '../../i18n';
import { triggerHaptic } from '../native/haptics';

export default function LanguageRegionPanel({ onChanged }) {
  const { lang, setLanguage } = useI18n();
  const select = (code) => {
    triggerHaptic('light');
    const applied = setLanguage(code);
    onChanged?.(applied);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card/80 p-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[.14em] text-primary">
            <Globe className="h-4 w-4" /> Idioma & Região Global
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            17 idiomas cobrindo todos os continentes, com suporte a RTL (Árabe) e fallback automático.
          </p>
        </div>
        <button type="button" onClick={() => select(detectDeviceLanguage())}
          className="flex min-h-10 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 text-xs font-black text-primary hover:bg-primary/20">
          <Sparkles className="h-3.5 w-3.5" /> Detectar do aparelho
        </button>
      </div>

      <div className="space-y-3">
        {CONTINENT_LANGUAGES.map((group) => (
          <div key={group.continent} className="rounded-2xl border border-border bg-card/70 p-4">
            <h3 className="mb-2.5 text-[11px] font-black uppercase tracking-[.14em] text-muted-foreground">{group.continent}</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((item) => {
                const active = lang === item.code;
                return (
                  <button key={item.code} type="button" onClick={() => select(item.code)}
                    className={`flex min-h-12 items-center justify-between rounded-xl border px-3.5 py-2 text-left transition ${active ? 'border-primary bg-primary/15 text-foreground' : 'border-border/70 bg-background/60 text-muted-foreground hover:border-primary/40 hover:text-foreground'}`}>
                    <div>
                      <div className="text-xs font-black text-foreground">{item.native}</div>
                      <div className="text-[10px] text-muted-foreground">{item.name} · {item.code}</div>
                    </div>
                    {active && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
