import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  ImageOff,
  Images,
  Layers,
  Lock,
  Package,
  Sparkles,
  Swords,
  UserRound,
} from 'lucide-react';
import Navbar from './Navbar';
import { useAuth } from './AuthContext';
import { loadCatalogSnapshot } from './services/catalog/catalogDataService.js';
import { deriveCatalogForms } from './services/catalog/catalogFormsService.js';
import { getMyCardArtwork, getMyCardOwnership } from './services/supabase/playerArtworkService.js';
import PlayerCardArtworkEditor from './src/components/player/PlayerCardArtworkEditor.jsx';
import FlipCardImage from "./src/components/wiki/FlipCardImage";
import Omnitrix3DGallery from "./Omnitrix3DGallery";
import { fetchCardFormsAndLinkedItem } from "./services/catalog/cardFormsSupabase.js";

const getName = (entity) => entity?.name || entity?.title || 'Sem nome';
const getRarity = (entity) => String(entity?.rarity || '').toUpperCase();
const normalize = (value) => String(value || '').trim().toLowerCase();
const entityLabel = (entity) =>
  entity?.entity_type === 'item' ? 'Item' : entity?.entity_type === 'boss' ? 'Boss' : 'Personagem';
const entityIcon = (entity) =>
  entity?.entity_type === 'item' ? Package : entity?.entity_type === 'boss' ? Swords : UserRound;

const FORM_TYPE_LABELS = {
  human: 'Humano',
  supernatural: 'Sobrenatural',
  transformation: 'Transformação',
  variant: 'Variante',
  awakened: 'Despertar',
  canonical: 'Forma',
};

function inferFormType(form) {
  const raw = normalize(form?.form_type || form?.formType || form?.category || form?.kind);
  if (raw) {
    if (raw.includes('human') || raw.includes('civil')) return 'human';
    if (raw.includes('super') || raw.includes('sobrenat') || raw.includes('demon') || raw.includes('vamp')) return 'supernatural';
    if (raw.includes('transf') || raw.includes('mode') || raw.includes('modo')) return 'transformation';
    if (raw.includes('var') || raw.includes('alt') || raw.includes('era')) return 'variant';
    if (raw.includes('awak') || raw.includes('despert')) return 'awakened';
    return raw;
  }
  const label = normalize(form?.name);
  if (/(humano|civil|caçador humano|cacador humano|1864)/.test(label)) return 'human';
  if (/(vampiro|lobisomem|demônio|demonio|estripador|ripper|nogitsune|marca de caim|alfa|beta|imortal|miguel|sangue de dem)/.test(label)) return 'supernatural';
  if (/(simbionte|cósmico|cosmico|quebra-mundos|bankai|gear|super saiyajin|instinto|despert)/.test(label)) return 'transformation';
  if (/(ferro|noir|2099|alternativ|clássic|classic|futur)/.test(label)) return 'variant';
  return 'canonical';
}

const formTypeLabel = (type) => FORM_TYPE_LABELS[type] || type;

export default function CardDetail() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [selectedFormId, setSelectedFormId] = useState('base');
  const [formSearch, setFormSearch] = useState('');
  const [formTypeFilter, setFormTypeFilter] = useState('all');
  const [eraFilter, setEraFilter] = useState('all');
  const [editorOpen, setEditorOpen] = useState(false);

  const snapshotQuery = useQuery({
    queryKey: ['catalog-snapshot-canonical'],
    queryFn: loadCatalogSnapshot,
    staleTime: 5 * 60_000,
  });
  const snapshot = snapshotQuery.data || { characters: [], items: [], bosses: [] };
  const allEntities = useMemo(
    () => [...(snapshot.characters || []), ...(snapshot.items || []), ...(snapshot.bosses || [])],
    [snapshot]
  );
  const entity = useMemo(
    () => allEntities.find((entry) => String(entry?.id || entry?.card_id || '') === String(id)) || null,
    [allEntities, id]
  );
  const allForms = useMemo(() => deriveCatalogForms(snapshot), [snapshot]);

  const ownershipQuery = useQuery({
    queryKey: ['my-card-ownership', id],
    queryFn: () => getMyCardOwnership(id),
    enabled: Boolean(isAuthenticated && id && entity),
    staleTime: 60_000,
  });
  const artworkQuery = useQuery({
    queryKey: ['my-card-artwork', id],
    queryFn: async () => (await getMyCardArtwork([id]))[0] || null,
    enabled: Boolean(isAuthenticated && id && entity),
    staleTime: 60_000,
  });

  const forms = useMemo(() => {
    if (!entity) return [];
    const entityId = String(entity.id || entity.card_id || '');
    const entityName = normalize(getName(entity));
    const entityType = entity.entity_type || 'character';
    return allForms
      .filter((form) => {
        const formEntityId = String(form.baseEntityId || form.baseCharacterId || form.card_id || '');
        const matchesId = formEntityId && formEntityId === entityId;
        const matchesName = normalize(form.baseName) === entityName;
        const matchesType = !form.entityType || form.entityType === entityType;
        return (matchesId || matchesName) && matchesType;
      })
      .map((form, index) => ({
        ...form,
        id: form.id || `form-${index}`,
        name: form.name || `Forma ${index + 1}`,
        image: form.image_url || form.imageUrl || '',
        formType: inferFormType(form),
        era: String(form.era || form.version || '').trim(),
        locked: form.locked === true || form.unlocked === false,
        order: Number.isFinite(Number(form.order)) ? Number(form.order) : index + 1,
      }))
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'pt-BR'));
  }, [allForms, entity]);

  const availableFormTypes = useMemo(() => {
    const types = new Set(forms.map((f) => f.formType).filter(Boolean));
    return [...types];
  }, [forms]);

  const baseEra = String(entity?.era || entity?.version || '').trim();
  const availableEras = useMemo(() => {
    const eras = new Set();
    if (baseEra) eras.add(baseEra);
    forms.forEach((f) => {
      if (f.era) eras.add(f.era);
    });
    return [...eras];
  }, [baseEra, forms]);

  const visibleForms = useMemo(
    () =>
      forms.filter((f) => {
        if (formTypeFilter !== 'all' && f.formType !== formTypeFilter) return false;
        if (eraFilter !== 'all' && (f.era || baseEra) !== eraFilter) return false;
        return true;
      }),
    [forms, formTypeFilter, eraFilter, baseEra]
  );

  useEffect(() => {
    setSelectedFormId('base');
    setFormTypeFilter('all');
    setEraFilter('all');
    setFormSearch('');
  }, [id]);

  const dbFormsQuery = useQuery({
    queryKey: ['card-forms-db', entity?.id],
    queryFn: () => fetchCardFormsAndLinkedItem(entity),
    enabled: Boolean(entity?.id),
    staleTime: 60000,
  });
  const dbForms = dbFormsQuery.data?.dbForms || [];
  const linkedItem = dbFormsQuery.data?.linkedItem || null;
  const mergedForms = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const f of dbForms) {
      if (f?.id && !seen.has(f.id)) {
        seen.add(f.id);
        out.push({ ...f, image: f.image_url || f.image || '', formType: f.form_type || f.formType || 'Transformação', locked: false });
      }
    }
    for (const f of forms) {
      if (f?.id && !seen.has(f.id)) {
        seen.add(f.id);
        out.push(f);
      }
    }
    return out;
  }, [dbForms, forms]);

  const filteredForms = useMemo(() => {
    const q = formSearch.trim().toLowerCase();
    return mergedForms.filter((f) => {
      if (formTypeFilter !== 'all' && f.formType !== formTypeFilter) return false;
      if (eraFilter !== 'all' && (f.era || baseEra) !== eraFilter) return false;
      if (q) {
        const hay = `${f.name || ''} ${f.era || ''} ${f.formType || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mergedForms, formTypeFilter, eraFilter, baseEra, formSearch]);
  const isManyForms = mergedForms.length >= 7;

  if (snapshotQuery.isLoading) return <Loading />;
  if (!entity) return <NotFound />;

  const selectedForm = selectedFormId === 'base' ? null : mergedForms.find((form) => form.id === selectedFormId) || null;
  const playerArtwork = artworkQuery.data;
  const image = selectedForm?.image || playerArtwork?.effective_url || entity.image_url || entity.imageUrl || '';
  const activeLabel = selectedForm?.name || 'Base';
  const activeEra = selectedForm?.era || baseEra;
  const activeFormType = selectedForm ? formTypeLabel(selectedForm.formType) : '';
  const rarity = getRarity(selectedForm) || getRarity(entity);
  const collectionName = entity.collection || entity.series || 'DeckVerse';
  const collectionId = entity.collection_id || entity.collectionCode || '';
  const EntityIcon = entityIcon(entity);
  const formSynopsis = (selectedForm?.synopsis || selectedForm?.description || '').trim();
  const synopsis = selectedForm
    ? (formSynopsis || `Forma canônica de ${getName(entity)}${activeEra ? ` (${activeEra})` : ''}.`)
    : (entity.synopsis || '');
  const extendedLore = selectedForm
    ? (selectedForm?.description && selectedForm.description.trim() !== formSynopsis ? selectedForm.description : '')
    : (entity.description || entity.lore || '');

  const cycleIds = ['base', ...filteredForms.filter((f) => !f.locked).map((f) => f.id)];
  const currentCycleIndex = Math.max(0, cycleIds.indexOf(selectedForm ? selectedForm.id : 'base'));
  const canCycle = cycleIds.length > 1;
  const stepForm = (delta) => {
    if (!canCycle) return;
    const nextIdx = (currentCycleIndex + delta + cycleIds.length) % cycleIds.length;
    setSelectedFormId(cycleIds[nextIdx]);
  };

  return (
    <div className="dv-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Link
            to={collectionId ? `/collections/${encodeURIComponent(collectionId)}` : '/collections'}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar à coleção
          </Link>
          {mergedForms.length > 0 && (
            <Link
              to="/forms"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-muted-foreground hover:bg-muted/50 hover:text-primary"
            >
              <Sparkles className="h-4 w-4" /> Todas as formas
            </Link>
          )}
        </div>

        <div className="grid gap-7 lg:grid-cols-[minmax(0,460px)_1fr] lg:gap-10">
          <section>
            <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_70px_rgba(0,0,0,.28)]">
              <div className="relative aspect-[2/3] bg-muted">
                {(mergedForms.length > 1 || entity.emblem_variant || linkedItem || entity.linked_item_id) ? (
                  <Omnitrix3DGallery
                    card={entity}
                    forms={mergedForms}
                    linkedItem={linkedItem}
                    selectedForm={selectedForm}
                    currentImage={image}
                    onSelectForm={(form) => setSelectedFormId(form ? form.id : 'base')}
                  />
                ) : forms.length === 1 && !selectedForm?.locked && (entity.image_url || entity.imageUrl || playerArtwork?.effective_url) && forms[0]?.image ? (
                  <FlipCardImage
                    frontImage={playerArtwork?.effective_url || entity.image_url || entity.imageUrl || ''}
                    frontName={getName(entity)}
                    frontBadge="Forma Base"
                    backImage={forms[0].image}
                    backName={forms[0].name}
                    backBadge={forms[0].formType || "Transformação"}
                  />
                ) : image ? (
                  <img
                    key={`${selectedFormId}-${image}`}
                    src={image}
                    alt={`${getName(entity)} — ${activeLabel}`}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_top,hsl(var(--primary)/.15),transparent_65%)]">
                    <ImageOff className="h-10 w-10 text-muted-foreground/35" />
                  </div>
                )}

                <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
                  {activeFormType && (
                    <span className="rounded-full border border-white/20 bg-black/65 px-2.5 py-1 text-[10px] font-black uppercase tracking-[.12em] text-primary backdrop-blur-md">
                      {activeFormType}
                    </span>
                  )}
                  {activeEra && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[10px] font-bold text-white/90 backdrop-blur-md">
                      <Clock className="h-3 w-3 text-secondary" /> {activeEra}
                    </span>
                  )}
                </div>

                <div className="absolute right-4 top-4 flex gap-2">
                  {playerArtwork && (
                    <div className="rounded-full border border-primary/30 bg-primary/15 px-3 py-1.5 text-[9px] font-black uppercase tracking-[.12em] text-primary backdrop-blur">
                      Minha arte
                    </div>
                  )}
                  {ownershipQuery.data && !selectedForm && (
                    <button
                      type="button"
                      onClick={() => setEditorOpen(true)}
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/20 bg-black/60 px-3 text-xs font-black text-white backdrop-blur hover:bg-primary hover:text-primary-foreground"
                      title="Personalizar arte"
                    >
                      <Images className="h-4 w-4" /> Personalizar
                    </button>
                  )}
                </div>

                <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-[.16em] text-white/65">
                      {forms.length > 0 ? 'Estado canônico' : entityLabel(entity)}
                    </div>
                    <div className="mt-1 truncate text-lg font-black text-white">
                      {forms.length > 0 ? activeLabel : getName(entity)}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {canCycle && (
                      <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/60 p-1 backdrop-blur">
                        <button
                          type="button"
                          onClick={() => stepForm(-1)}
                          aria-label="Forma anterior"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="px-1 text-[10px] font-black tabular-nums text-white/85">
                          {currentCycleIndex + 1}/{cycleIds.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => stepForm(1)}
                          aria-label="Próxima forma"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                    {rarity && (
                      <span className="rounded-full border border-white/20 bg-black/60 px-3 py-1.5 text-xs font-black tracking-[.12em] text-white backdrop-blur">
                        {rarity}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {forms.length > 0 && (
              <div className="mt-4 rounded-2xl border border-border bg-card p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.14em] text-muted-foreground">
                    <Sparkles className="h-4 w-4 text-primary" /> Formas &amp; Eras ({mergedForms.length})
                  </div>
                  {selectedForm && (
                    <button
                      type="button"
                      onClick={() => setSelectedFormId('base')}
                      className="text-[11px] font-bold text-primary hover:underline"
                    >
                      Voltar à Base
                    </button>
                  )}
                </div>

                {availableFormTypes.length > 1 && (
                  <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
                    <FilterPill
                      label="Todos os tipos"
                      active={formTypeFilter === 'all'}
                      onClick={() => setFormTypeFilter('all')}
                    />
                    {availableFormTypes.map((ft) => (
                      <FilterPill
                        key={ft}
                        label={formTypeLabel(ft)}
                        active={formTypeFilter === ft}
                        onClick={() => setFormTypeFilter(ft)}
                      />
                    ))}
                  </div>
                )}

                {availableEras.length > 1 && (
                  <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
                    <FilterPill
                      label="Todas as eras"
                      active={eraFilter === 'all'}
                      onClick={() => setEraFilter('all')}
                    />
                    {availableEras.map((era) => (
                      <FilterPill
                        key={era}
                        label={era}
                        active={eraFilter === era}
                        onClick={() => setEraFilter(era)}
                      />
                    ))}
                  </div>
                )}

                {isManyForms && (
                  <div className="relative mb-2.5">
                    <input
                      type="text"
                      value={formSearch}
                      onChange={(e) => setFormSearch(e.target.value)}
                      placeholder={`Buscar entre ${mergedForms.length} formas...`}
                      className="h-9 w-full rounded-xl border border-border bg-background px-3 pr-8 text-xs font-medium text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                    />
                    {formSearch && (
                      <button
                        type="button"
                        onClick={() => setFormSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-0.5 text-xs font-black text-muted-foreground hover:text-foreground"
                        aria-label="Limpar busca de formas"
                      >
                        ×
                      </button>
                    )}
                  </div>
                )}

                {isManyForms ? (
                  <div className="grid max-h-[280px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                    {(!formSearch.trim() || 'base'.includes(formSearch.trim().toLowerCase())) && (
                      <button
                        type="button"
                        onClick={() => setSelectedFormId('base')}
                        className={`flex flex-col items-center rounded-xl border p-1.5 text-center transition ${
                          selectedFormId === 'base'
                            ? 'border-primary bg-primary/15 ring-1 ring-primary'
                            : 'border-border bg-background/70 hover:border-primary/40'
                        }`}
                      >
                        <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                          {(playerArtwork?.effective_url || entity.image_url || entity.imageUrl) && (
                            <img
                              src={playerArtwork?.effective_url || entity.image_url || entity.imageUrl}
                              alt="Base"
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          )}
                        </div>
                        <span className="mt-1 line-clamp-1 w-full text-[10px] font-black text-foreground">Base</span>
                      </button>
                    )}
                    {filteredForms.map((form) => (
                      <button
                        key={form.id}
                        type="button"
                        disabled={form.locked}
                        onClick={() => !form.locked && setSelectedFormId(form.id)}
                        className={`flex flex-col items-center rounded-xl border p-1.5 text-center transition ${
                          selectedFormId === form.id
                            ? 'border-primary bg-primary/15 ring-1 ring-primary'
                            : 'border-border bg-background/70 hover:border-primary/40'
                        } ${form.locked ? 'opacity-45' : ''}`}
                      >
                        <div className="aspect-square w-full overflow-hidden rounded-lg bg-muted">
                          {form.image && (
                            <img
                              src={form.image}
                              alt={form.name}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover object-top"
                            />
                          )}
                        </div>
                        <span className="mt-1 line-clamp-1 w-full text-[10px] font-bold text-foreground">{form.name}</span>
                      </button>
                    ))}
                    {!filteredForms.length && (
                      <div className="col-span-full py-6 text-center text-xs text-muted-foreground">
                        Nenhuma forma encontrada para "{formSearch}".
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    <FormButton
                      label="Base"
                      sublabel={baseEra || entityLabel(entity)}
                      thumb={playerArtwork?.effective_url || entity.image_url || entity.imageUrl || ''}
                      active={selectedFormId === 'base'}
                      onClick={() => setSelectedFormId('base')}
                    />
                    {filteredForms.map((form) => (
                      <FormButton
                        key={form.id}
                        label={form.name}
                        sublabel={form.era || formTypeLabel(form.formType)}
                        thumb={form.image}
                        locked={form.locked}
                        active={selectedFormId === form.id}
                        onClick={() => !form.locked && setSelectedFormId(form.id)}
                      />
                    ))}
                  </div>
                )}

                {selectedForm && (
                  <div className="mt-3 rounded-xl border border-primary/25 bg-primary/5 p-3 lg:hidden">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-[.12em] text-primary">
                      <span className="truncate">{selectedForm.name}</span>
                      {activeEra && <span className="shrink-0 opacity-80">{activeEra}</span>}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-foreground/90">{synopsis}</p>
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="min-w-0 lg:pt-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-primary">
              <EntityIcon className="h-4 w-4" /> {entityLabel(entity)} · {collectionName}
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-[-.04em] sm:text-5xl">{getName(entity)}</h1>
            {selectedForm && (
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-primary">
                <Layers className="h-4 w-4" /> Exibindo: {selectedForm.name}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {rarity && <MetaChip label="Raridade" value={rarity} />}
              {!rarity && entity.rarityReviewed === false && <MetaChip label="Raridade" value="Em revisão" />}
              {activeEra && <MetaChip label="Era" value={activeEra} />}
              {activeFormType && <MetaChip label="Estado" value={activeFormType} />}
              {entity.role && <MetaChip label="Núcleo" value={entity.role} />}
              {forms.length > 0 && <MetaChip label="Formas" value={String(forms.length)} />}
            </div>

            <div className="mt-7 rounded-2xl border border-primary/25 bg-card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-[.14em]">
                <BookOpen className="h-4 w-4 text-primary" /> Sinopse de códice
                {selectedForm && (
                  <span className="ml-auto rounded-md bg-primary/15 px-2 py-0.5 text-[10px] font-extrabold text-primary">
                    {activeLabel}
                  </span>
                )}
              </h2>
              <p className="mt-3 text-[15px] font-medium leading-7 text-foreground/90">
                {synopsis || 'Sinopse editorial em revisão.'}
              </p>
            </div>

            {extendedLore && extendedLore !== synopsis && (
              <details className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
                <summary className="cursor-pointer text-sm font-black uppercase tracking-[.14em]">
                  Lore estendida
                </summary>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-muted-foreground">{extendedLore}</p>
              </details>
            )}

            {forms.length > 0 && (
              <div className="mt-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-black uppercase tracking-[.14em]">Linhas de transformação</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Toque em qualquer forma para alternar arte, era e sinopse canônica.
                    </p>
                  </div>
                  <Sparkles className="h-5 w-5 shrink-0 text-primary" />
                </div>
                <div className="mt-4 space-y-2">
                  <ProgressRow
                    name="Base"
                    badge={baseEra || entityLabel(entity)}
                    synopsis={entity.synopsis}
                    active={selectedFormId === 'base'}
                    unlocked
                    onSelect={() => setSelectedFormId('base')}
                  />
                  {forms.map((form) => (
                    <ProgressRow
                      key={form.id}
                      name={form.name}
                      badge={form.era ? `${formTypeLabel(form.formType)} · ${form.era}` : formTypeLabel(form.formType)}
                      synopsis={form.synopsis}
                      active={selectedFormId === form.id}
                      unlocked={!form.locked}
                      onSelect={() => !form.locked && setSelectedFormId(form.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
      {editorOpen && (
        <PlayerCardArtworkEditor
          card={{ ...entity, id: entity.id || entity.card_id }}
          currentArtwork={playerArtwork}
          onClose={() => setEditorOpen(false)}
          onSaved={async () => {
            await queryClient.invalidateQueries({ queryKey: ['my-card-artwork', id] });
            setEditorOpen(false);
          }}
        />
      )}
    </div>
  );
}

function Loading() {
  return (
    <div className="dv-screen bg-background">
      <Navbar />
      <main className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,460px)_1fr] lg:px-8">
        <div className="aspect-[2/3] animate-pulse rounded-3xl border border-border bg-card" />
        <div className="space-y-4">
          <div className="h-10 w-2/3 animate-pulse rounded-xl bg-card" />
          <div className="h-5 w-1/3 animate-pulse rounded-xl bg-card" />
          <div className="h-32 animate-pulse rounded-2xl bg-card" />
        </div>
      </main>
    </div>
  );
}

function NotFound() {
  return (
    <div className="dv-screen bg-background">
      <Navbar />
      <main className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <ImageOff className="h-10 w-10 text-muted-foreground/40" />
        <h1 className="mt-4 text-2xl font-black">Entidade não encontrada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ela pode ter sido removida, desativada ou ainda não estar sincronizada.
        </p>
        <Link
          to="/collections"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-extrabold"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar às coleções
        </Link>
      </main>
    </div>
  );
}

function FilterPill({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[.08em] transition ${
        active
          ? 'border-secondary bg-secondary/15 text-secondary'
          : 'border-border/80 bg-background/60 text-muted-foreground hover:text-foreground'
      }`}
    >
      {label}
    </button>
  );
}

function FormButton({ label, sublabel, thumb, active, locked, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={locked}
      className={`flex min-h-12 shrink-0 items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left transition ${
        active
          ? 'border-primary/60 bg-primary/15 text-primary ring-1 ring-primary/30'
          : locked
            ? 'cursor-not-allowed border-border bg-background/50 text-muted-foreground/50'
            : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
      }`}
    >
      {thumb && (
        <img
          src={thumb}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-8 w-6 shrink-0 rounded-md object-cover object-top"
        />
      )}
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-xs font-extrabold">
          {locked && <Lock className="h-3.5 w-3.5 shrink-0" />}
          <span className="truncate">{label}</span>
        </div>
        {sublabel && <div className="truncate text-[10px] font-semibold opacity-75">{sublabel}</div>}
      </div>
    </button>
  );
}

function MetaChip({ label, value }) {
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2">
      <div className="text-[9px] font-bold uppercase tracking-[.13em] text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-xs font-extrabold">{value}</div>
    </div>
  );
}

function ProgressRow({ name, badge, synopsis, active, unlocked, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={!unlocked}
      className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition ${
        active
          ? 'border-primary/60 bg-primary/15 ring-1 ring-primary/25'
          : unlocked
            ? 'border-border bg-background/60 hover:border-primary/40 hover:bg-background'
            : 'cursor-not-allowed border-border/70 bg-background/40 opacity-60'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className={`text-sm font-bold ${active ? 'text-primary' : 'text-foreground'}`}>{name}</span>
          {badge && (
            <span className="ml-2 inline-block rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
              {badge}
            </span>
          )}
        </div>
        {unlocked ? (
          <span className={`shrink-0 text-[11px] font-extrabold ${active ? 'text-primary' : 'text-emerald-300'}`}>
            {active ? 'Ativa' : 'Catalogada'}
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-extrabold text-muted-foreground">
            <Lock className="h-3.5 w-3.5" /> Bloqueada
          </span>
        )}
      </div>
      {synopsis && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{synopsis}</p>}
    </button>
  );
}
