import { registerNativeBackHandler } from './src/native/capacitorBridge.js';
import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, Sparkles, X } from 'lucide-react';
import OmnitrixEmblem, { getOmnitrixMeta } from './OmnitrixEmblem';

export default function Omnitrix3DGallery({
  card,
  forms = [],
  linkedItem = null,
  selectedForm = null,
  onSelectForm,
  currentImage = '',
}) {
  const [open, setOpen] = useState(false);
  React.useEffect(() => (open ? registerNativeBackHandler(() => { setOpen(false); return true; }) : undefined), [open]);
  const [flashKey, setFlashKey] = useState(0);
  const [focusIdx, setFocusIdx] = useState(0);
  const [typeFilter, setTypeFilter] = useState('Todos');
  const [query, setQuery] = useState('');

  const variant = card?.emblem_variant || null;
  const meta = getOmnitrixMeta(variant || 'prototype');
  const glowColor = card?.accent_color || (variant ? meta.glow : '#22d3ee');

  const types = useMemo(() => {
    const uniq = Array.from(new Set(forms.map((f) => f.form_type || f.type).filter(Boolean)));
    return uniq.length > 1 ? ['Todos', ...uniq] : [];
  }, [forms]);

  // Lista unificada no Inventário 3D: [Forma Base, ...formas filtradas]
  const carouselItems = useMemo(() => {
    const baseItem = {
      id: '__base__',
      name: card?.name || 'Forma Base',
      form_type: 'Forma Base',
      era: card?.era || '',
      image_url: card?.image_url || card?.imageUrl || '',
      synopsis: card?.synopsis || '',
      isBase: true,
    };
    const q = query.trim().toLowerCase();
    const filtered = forms.filter((f) => {
      const ftype = f.form_type || f.type || '';
      if (typeFilter !== 'Todos' && ftype !== typeFilter) return false;
      if (q && !String(f.name || '').toLowerCase().includes(q)) return false;
      return true;
    });
    return [baseItem, ...filtered];
  }, [card, forms, typeFilter, query]);

  useEffect(() => {
    if (focusIdx >= carouselItems.length) setFocusIdx(0);
  }, [carouselItems.length, focusIdx]);

  const triggerFlash = () => setFlashKey((k) => k + 1);

  const handleOpenGallery = () => {
    if (!forms.length) return;
    triggerFlash();
    const curIdx = selectedForm
      ? carouselItems.findIndex((x) => x.id === selectedForm.id)
      : 0;
    setFocusIdx(curIdx >= 0 ? curIdx : 0);
    setOpen(true);
  };

  const handleConfirmForm = (item) => {
    triggerFlash();
    if (onSelectForm) {
      if (item.isBase) {
        onSelectForm(null);
      } else {
        onSelectForm({
          ...item,
          image: item.image_url || item.image || '',
        });
      }
    }
    setTimeout(() => setOpen(false), 180);
  };

  return (
    <>
      {/* CARTA PRINCIPAL 2:3 CLICÁVEL COM SÍMBOLO ANIMADO + FLASH DE LUZ */}
      <div
        onClick={handleOpenGallery}
        role={forms.length ? 'button' : undefined}
        tabIndex={forms.length ? 0 : undefined}
        onKeyDown={(e) => e.key === 'Enter' && handleOpenGallery()}
        className="group relative h-full w-full cursor-pointer overflow-hidden bg-black transition duration-300"
        style={{
          borderColor: `${glowColor}55`,
          boxShadow: `0 0 36px ${glowColor}22`,
        }}
      >
        {/* Marca d'água vetorial no fundo */}
        {variant && (
          <div className="pointer-events-none absolute -right-10 -top-10 z-0">
            <OmnitrixEmblem variant={variant} size={200} watermark animated />
          </div>
        )}

        {/* Imagem 2:3 da carta ou forma ativa */}
        {currentImage ? (
          <img
            src={currentImage}
            alt={selectedForm?.name || card?.name}
            className="relative z-10 h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="relative z-10 flex h-full w-full items-center justify-center bg-black">
            {variant && <OmnitrixEmblem variant={variant} size={88} animated />}
          </div>
        )}

        {/* Gradiente AMOLED */}
        <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-b from-black/60 via-transparent to-black/90" />

        {/* Topo direito: Símbolo vetorial animado do Omnitrix */}
        <div className="absolute right-3.5 top-3.5 z-30 flex items-center gap-2">
          <span
            className="rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-[.14em] backdrop-blur-md"
            style={{
              backgroundColor: 'rgba(0,0,0,0.72)',
              borderColor: `${glowColor}66`,
              color: glowColor,
            }}
          >
            {selectedForm ? selectedForm.name : (card?.era || 'Forma Base')}
          </span>

          {variant && (
            <div className="rounded-full bg-black/70 p-1 backdrop-blur-md">
              <OmnitrixEmblem variant={variant} size={34} animated />
            </div>
          )}
        </div>

        {/* Rodapé: Dispositivo Atrelado + Botão Galeria 3D */}
        <div className="absolute inset-x-0 bottom-0 z-30 flex flex-col gap-2 p-3.5">
          {linkedItem && (
            <Link
              to={`/card/${encodeURIComponent(linkedItem.id)}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex w-fit max-w-full items-center gap-2 rounded-full border bg-black/80 px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-md transition hover:border-white/50"
              style={{ borderColor: `${glowColor}66` }}
            >
              <OmnitrixEmblem variant={variant || 'prototype'} size={16} animated />
              <span className="truncate">{linkedItem.name}</span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </Link>
          )}
          {forms.length > 0 && (
            <div
              className="inline-flex w-fit items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-extrabold text-white backdrop-blur-md"
              style={{ backgroundColor: 'rgba(0,0,0,0.82)', borderColor: `${glowColor}88` }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: glowColor }} />
              <span>Toque para abrir Galeria 3D ({forms.length} formas)</span>
            </div>
          )}
        </div>

        {/* Flash de luz na cor do relógio ao transformar */}
        {flashKey > 0 && (
          <div
            key={flashKey}
            className="dv-flash-burst absolute inset-0 z-40 rounded-3xl"
            style={{
              background: `radial-gradient(circle, #ffffff 0%, ${glowColor} 42%, transparent 78%)`,
            }}
          />
        )}
      </div>



      {/* MODAL AMOLED — INVENTÁRIO 3D COVERFLOW DE TRANSFORMAÇÕES */}
      {open && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-between bg-black/95 p-4 backdrop-blur-xl sm:p-6">
          {/* Flash de tela cheia na cor do relógio */}
          {flashKey > 0 && (
            <div
              key={`modal-${flashKey}`}
              className="dv-flash-burst fixed inset-0 z-[110]"
              style={{
                background: `radial-gradient(circle, #ffffff 0%, ${glowColor}cc 35%, transparent 72%)`,
              }}
            />
          )}

          {/* Barra superior */}
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {variant && <OmnitrixEmblem variant={variant} size={36} animated />}
              <div>
                <div className="text-[10px] font-black uppercase tracking-[.16em]" style={{ color: glowColor }}>
                  {card?.era || 'Inventário de Transformações'}
                </div>
                <h2 className="text-base font-black text-white sm:text-lg">{card?.name}</h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:bg-white/15"
              aria-label="Fechar inventário 3D"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Busca + Sub-filtros */}
          <div className="mx-auto mt-3 flex w-full max-w-5xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {types.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setTypeFilter(t); setFocusIdx(0); }}
                  className="rounded-full border px-3 py-1 text-[11px] font-extrabold transition"
                  style={
                    typeFilter === t
                      ? { backgroundColor: glowColor, borderColor: glowColor, color: '#000000' }
                      : { backgroundColor: '#07090d', borderColor: 'rgba(255,255,255,0.14)', color: '#cbd5e1' }
                  }
                >
                  {t}
                </button>
              ))}
            </div>

            <label className="relative block w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/50" />
              <input
                value={query}
                onChange={(e) => { setQuery(e.target.value); setFocusIdx(0); }}
                placeholder="Filtrar transformação..."
                className="h-9 w-full rounded-full border border-white/15 bg-[#07090d] pl-9 pr-3 text-xs text-white outline-none focus:border-white/40"
              />
            </label>
          </div>

          {/* PALCO 3D COVERFLOW */}
          <div className="dv-stage-3d relative mx-auto my-4 flex w-full max-w-5xl flex-1 items-center justify-center overflow-hidden">
            <button
              type="button"
              onClick={() => setFocusIdx((i) => (i - 1 + carouselItems.length) % carouselItems.length)}
              className="absolute left-1 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/80 text-white hover:border-white/50 sm:left-4"
              aria-label="Anterior"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <div className="relative flex h-[360px] w-full items-center justify-center sm:h-[430px]">
              {carouselItems.map((item, idx) => {
                const offset = idx - focusIdx;
                if (Math.abs(offset) > 2) return null;
                const isCenter = offset === 0;
                const translateX = offset * 175;
                const rotateY = offset * -28;
                const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.8 : 0.64;
                const zIndex = 20 - Math.abs(offset) * 5;
                const opacity = isCenter ? 1 : Math.abs(offset) === 1 ? 0.68 : 0.35;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (isCenter ? handleConfirmForm(item) : setFocusIdx(idx))}
                    className="dv-card-3d absolute aspect-[2/3] w-[210px] overflow-hidden rounded-3xl border bg-[#07090d] text-left sm:w-[250px]"
                    style={{
                      transform: `translateX(${translateX}px) scale(${scale}) rotateY(${rotateY}deg)`,
                      zIndex,
                      opacity,
                      borderColor: isCenter ? glowColor : 'rgba(255,255,255,0.16)',
                      boxShadow: isCenter ? `0 0 42px ${glowColor}55` : '0 12px 30px rgba(0,0,0,0.8)',
                    }}
                  >
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="h-full w-full object-cover object-top" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-black">
                        <OmnitrixEmblem variant={variant || 'prototype'} size={64} animated={isCenter} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-3.5">
                      <div className="text-[10px] font-black uppercase tracking-[.14em]" style={{ color: glowColor }}>
                        {item.form_type || 'Transformação'}
                      </div>
                      <div className="text-base font-black text-white">{item.name}</div>
                      {isCenter && (
                        <div className="mt-1 text-[11px] font-bold text-white/75">
                          Toque para transformar
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setFocusIdx((i) => (i + 1) % carouselItems.length)}
              className="absolute right-1 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/80 text-white hover:border-white/50 sm:right-4"
              aria-label="Próxima"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          {/* Sinopse da forma focada + contador */}
          <div className="mx-auto w-full max-w-2xl rounded-2xl border border-white/10 bg-[#07090d] p-3.5 text-center">
            <div className="text-xs font-extrabold text-white">
              {carouselItems[focusIdx]?.name} ({focusIdx + 1}/{carouselItems.length})
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/70">
              {carouselItems[focusIdx]?.synopsis || 'Toque na carta central para ativar esta transformação.'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
