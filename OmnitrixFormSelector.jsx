import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import OmnitrixEmblem, { getOmnitrixMeta } from './OmnitrixEmblem';

export default function OmnitrixFormSelector({ card, forms = [], linkedItem = null, onSelectForm }) {
  const [activeId, setActiveId] = useState(null);
  const [filterType, setFilterType] = useState('Todos');

  const meta = getOmnitrixMeta(card?.emblem_variant);
  const types = useMemo(() => {
    const uniq = Array.from(new Set(forms.map((f) => f.form_type).filter(Boolean)));
    return uniq.length > 1 ? ['Todos', ...uniq] : [];
  }, [forms]);

  const visibleForms = useMemo(() => {
    if (filterType === 'Todos') return forms;
    return forms.filter((f) => f.form_type === filterType);
  }, [forms, filterType]);

  const handlePick = (form) => {
    const next = form?.id === activeId ? null : form;
    setActiveId(next ? next.id : null);
    if (onSelectForm) onSelectForm(next);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-card/80 p-4 shadow-lg">
      {/* Marca d'água do Omnitrix no fundo */}
      {card?.emblem_variant && (
        <div className="pointer-events-none absolute -right-8 -top-8">
          <OmnitrixEmblem variant={card.emblem_variant} size={170} watermark />
        </div>
      )}

      {/* Cabeçalho com Símbolo + Vínculo clicável do Omnitrix */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {card?.emblem_variant && <OmnitrixEmblem variant={card.emblem_variant} size={30} />}
          <div>
            <div className="text-[11px] font-black uppercase tracking-[.14em]" style={{ color: meta.core }}>
              {card?.era || 'Transformações'}
            </div>
            <div className="text-sm font-extrabold text-foreground">
              Catálogo Interativo ({forms.length} {forms.length === 1 ? 'forma' : 'formas'})
            </div>
          </div>
        </div>

        {linkedItem && (
          <Link
            to={`/card/${encodeURIComponent(linkedItem.id)}`}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-xs font-extrabold text-white transition hover:border-primary/60"
          >
            <OmnitrixEmblem variant={card?.emblem_variant} size={16} />
            <span>{linkedItem.name}</span>
          </Link>
        )}
      </div>

      {/* Sub-filtros (Base / Supremas / Fusões) */}
      {types.length > 0 && (
        <div className="relative z-10 mt-3 flex flex-wrap gap-1.5">
          {types.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                filterType === t
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-background/70 text-muted-foreground hover:text-foreground'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {/* Grade interativa de aliens / formas (2:3) */}
      <div className="relative z-10 mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
        <button
          type="button"
          onClick={() => handlePick(null)}
          className={`flex flex-col items-center rounded-xl border p-1.5 text-left transition ${
            activeId === null
              ? 'border-primary bg-primary/15 ring-1 ring-primary'
              : 'border-border/70 bg-background/60 hover:border-primary/40'
          }`}
        >
          <div className="aspect-[2/3] w-full overflow-hidden rounded-lg bg-black/40">
            {card?.image_url && (
              <img src={card.image_url} alt={card.name} className="h-full w-full object-cover object-top" />
            )}
          </div>
          <span className="mt-1 line-clamp-1 w-full text-center text-[10px] font-extrabold text-foreground">
            Forma Base
          </span>
        </button>

        {visibleForms.map((f) => {
          const selected = activeId === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => handlePick(f)}
              className={`flex flex-col items-center rounded-xl border p-1.5 text-left transition ${
                selected
                  ? 'border-primary bg-primary/15 ring-1 ring-primary'
                  : 'border-border/70 bg-background/60 hover:border-primary/40'
              }`}
            >
              <div className="aspect-[2/3] w-full overflow-hidden rounded-lg bg-black/40">
                {f.image_url ? (
                  <img src={f.image_url} alt={f.name} loading="lazy" className="h-full w-full object-cover object-top" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <OmnitrixEmblem variant={card?.emblem_variant} size={28} watermark />
                  </div>
                )}
              </div>
              <span className="mt-1 line-clamp-1 w-full text-center text-[10px] font-extrabold text-foreground">
                {f.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
