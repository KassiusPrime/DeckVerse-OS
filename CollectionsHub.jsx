import { UI_PRESETS, useUiPrefs } from './src/utils/uiPrefs.js';
import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, ImageOff, Layers, Package, Search, Skull, Sparkles, Swords, UserRound } from 'lucide-react';
import Navbar from './Navbar';
import { collectionMatches, loadCatalogSnapshot } from './services/catalog/catalogDataService.js';
import { deriveCatalogForms, formMatchesCollection } from './services/catalog/catalogFormsService.js';
import { CATALOG_TABS, resolveCollectionMeta } from './src/data/catalogTaxonomy.js';

const PAGE_SIZE = 48;
const normalize = (value) => String(value ?? '').trim().toLowerCase();
const normSearch = (value) => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const getName = (entity) => entity?.name || entity?.title || 'Sem nome';
const getSummary = (entity) => entity?.synopsis || entity?.description || '';
const alphaCompare = (a, b) => getName(a).localeCompare(getName(b), 'pt-BR', { sensitivity: 'base', numeric: true });

function collectionPath(collection) {
  const key = collection?.id || collection?.code || collection?.name;
  return `/collections/${encodeURIComponent(key)}`;
}

function Media({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_top,hsl(var(--primary)/.18),transparent_62%)]">
        <ImageOff className="h-8 w-8 text-muted-foreground/25" />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" decoding="async" className={className} onError={() => setFailed(true)} />;
}

function CollectionCover({ src, name, className = '' }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (src && !failed) {
    const fitClass = `${String(className || '').replace(/\bobject-contain\b/g, 'object-cover')} object-cover`.trim();
    return <img src={src} alt={name} loading="lazy" decoding="async" className={fitClass} onError={() => setFailed(true)} />;
  }

  return (
    <div role="img" aria-label={`${name} — capa em preparação`} className="absolute inset-0 overflow-hidden bg-[#031017]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(22,238,244,.24),transparent_38%),radial-gradient(circle_at_82%_14%,rgba(124,92,255,.22),transparent_34%),linear-gradient(135deg,#031017,#09111f_55%,#07121a)]" />
      <div className="archive-grid absolute inset-0 opacity-30" />
      <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-cyan-300/10" />
      <div className="absolute -right-6 -top-10 h-40 w-40 rounded-full border border-violet-300/10" />
      <div className="absolute inset-0 flex items-center justify-center px-6 pb-14">
        <div className="flex flex-col items-center text-center">
          <img src="/assets/brand/deckverse-mark.svg" alt="" aria-hidden="true" className="h-16 w-16 rounded-[22%] opacity-90 drop-shadow-[0_0_24px_rgba(22,238,244,.28)] sm:h-20 sm:w-20" />
          <div className="mt-3 font-orbitron text-[10px] font-extrabold uppercase tracking-[.24em] text-cyan-100/90">DeckVerse OS</div>
          <div className="mt-1 text-[10px] font-bold uppercase tracking-[.16em] text-white/60">Capa em preparação</div>
        </div>
      </div>
    </div>
  );
}

function CollectionGridCard({ collection, counts, meta }) {
  const image = collection.cover_url || collection.image_url || '';
  const summary = getSummary(collection);
  const [prefs] = useUiPrefs();
  const isOverlay = prefs.cardLayout === 'overlay';
  const isCompact = prefs.gridColumns === '3';
  const badgeLabel = meta?.publisher || collection.category || 'Coleção';

  if (isOverlay) {
    return (
      <Link to={collectionPath(collection)}
        className="group relative flex aspect-[2/3] flex-col justify-between overflow-hidden rounded-2xl border border-primary/35 bg-card shadow-[0_8px_30px_rgba(0,0,0,.45)] transition duration-300 hover:-translate-y-1 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70">
        <CollectionCover src={image} name={getName(collection)} className="absolute inset-0 h-full w-full object-cover object-top transition duration-700 group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/15 to-black/95" />
        <div className="relative z-10 flex items-center justify-between gap-2 p-2.5">
          <span className="truncate rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[.1em] text-primary backdrop-blur-md">{badgeLabel}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-white/80" />
        </div>
        <div className="relative z-10 p-3">
          <h3 className="line-clamp-2 text-sm font-black leading-tight text-white sm:text-base">{getName(collection)}</h3>
          {prefs.showSynopsis && summary && <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-white/75">{summary}</p>}
          {prefs.showBadges && (
            <div className="mt-2 flex flex-wrap gap-1 text-[10px] font-bold text-white/90">
              <span className="rounded-md bg-black/70 px-1.5 py-0.5">{counts.characters} pers.</span>
              {counts.bosses > 0 && <span className="rounded-md bg-destructive/45 px-1.5 py-0.5 text-red-100">{counts.bosses} {counts.bosses === 1 ? 'boss' : 'bosses'}</span>}
              {counts.items > 0 && <span className="rounded-md bg-secondary/40 px-1.5 py-0.5 text-teal-100">{counts.items} {counts.items === 1 ? 'item' : 'itens'}</span>}
            </div>
          )}
        </div>
      </Link>
    );
  }

  return (
    <Link to={collectionPath(collection)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-md transition duration-300 hover:-translate-y-0.5 hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted/20">
        <CollectionCover src={image} name={getName(collection)} className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]" />
        {!isCompact && (
          <span className="absolute left-2 top-2 max-w-[82%] truncate rounded-full border border-white/15 bg-black/70 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[.1em] text-primary backdrop-blur-md">{badgeLabel}</span>
        )}
      </div>
      <div className={`flex flex-1 flex-col justify-between border-t border-border/70 bg-card ${isCompact ? 'p-2' : 'p-3'}`}>
        <div>
          <div className="flex items-start justify-between gap-1">
            <h3 className={`line-clamp-2 font-black leading-snug tracking-tight text-foreground ${isCompact ? 'text-xs' : 'text-sm sm:text-base'}`}>{getName(collection)}</h3>
            {!isCompact && <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />}
          </div>
          {prefs.showSynopsis && summary && !isCompact && <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">{summary}</p>}
        </div>
        {prefs.showBadges && !isCompact && (
          <div className="mt-2.5 flex flex-wrap gap-1 text-[10px] font-bold">
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-foreground/90">{counts.characters} pers.</span>
            {counts.bosses > 0 && <span className="rounded-md bg-destructive/20 px-1.5 py-0.5 text-red-300">{counts.bosses} {counts.bosses === 1 ? 'boss' : 'bosses'}</span>}
            {counts.items > 0 && <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-primary">{counts.items} {counts.items === 1 ? 'item' : 'itens'}</span>}
          </div>
        )}
      </div>
    </Link>
  );
}

function AssetCard({ entity, kind }) {
  const [prefs] = useUiPrefs();
  const name = getName(entity);
  const isForm = kind === 'form';
  const isItem = kind === 'item';
  const isBoss = kind === 'boss';
  const isOverlay = prefs.cardLayout === 'overlay';
  const isCompact = prefs.gridColumns === '3';
  const image = entity.image_url || entity.imageUrl || '';
  const label = isForm ? (entity.baseName || 'Forma') : isItem ? 'Item' : isBoss ? 'Boss' : 'Personagem';
  const targetId = isForm ? entity.baseCharacterId : entity.id;
  const ptAlias = prefs.showPtAlias && Array.isArray(entity.aliases)
    ? entity.aliases.find((a) => a && a.toLowerCase() !== name.toLowerCase() && !name.toLowerCase().includes(a.toLowerCase()))
    : '';
  const borderClass = isBoss
    ? 'border-destructive/45 hover:border-destructive'
    : isItem
      ? 'border-secondary/35 hover:border-secondary/70'
      : 'border-border/80 hover:border-primary/50';

  const topBadge = (isBoss || isItem) && (
    <div className="pointer-events-none absolute left-2 top-2 z-10">
      {isBoss ? (
        <span className="inline-flex items-center gap-1 rounded-md bg-destructive/90 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-destructive-foreground shadow">
          <Skull className="h-3 w-3" /> Boss
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-md bg-secondary/90 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-secondary-foreground shadow">
          <Package className="h-3 w-3" /> Item
        </span>
      )}
    </div>
  );

  const content = isOverlay ? (
    <div className={`group overflow-hidden rounded-2xl border bg-card text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_48px_rgba(0,0,0,.3)] ${borderClass}`}>
      <div className="relative aspect-[2/3] overflow-hidden bg-muted">
        <Media src={image} alt={name} className={`absolute inset-0 h-full w-full transition duration-500 group-hover:scale-[1.03] ${isItem ? 'object-cover object-center' : 'object-cover object-top'}`} />
        {topBadge}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />
        <div className="absolute inset-x-3 bottom-3">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-[.1em] text-white/75">{label}{entity.rarity ? ` · ${entity.rarity}` : ''}</div>
          <h3 className="line-clamp-2 text-sm font-black leading-tight text-white sm:text-base">{name}</h3>
          {ptAlias && <p className="mt-0.5 truncate text-[11px] text-white/70">{ptAlias}</p>}
        </div>
      </div>
    </div>
  ) : (
    <div className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_36px_rgba(0,0,0,.3)] ${borderClass}`}>
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
        <Media src={image} alt={name} className={`h-full w-full transition duration-500 group-hover:scale-[1.03] ${isItem ? 'object-cover object-center' : 'object-cover object-top'}`} />
        {topBadge}
      </div>
      <div className={`flex flex-1 flex-col justify-between border-t border-border/70 bg-card ${isCompact ? 'p-2' : 'p-2.5 sm:p-3'}`}>
        <div>
          {!isCompact && (
            <div className="mb-0.5 text-[10px] font-bold uppercase tracking-[.08em] text-muted-foreground">
              {label}{entity.rarity ? ` · ${entity.rarity}` : ''}
            </div>
          )}
          <h3 className={`line-clamp-2 font-black leading-snug text-foreground ${isCompact ? 'text-xs' : 'text-xs sm:text-sm'}`}>{name}</h3>
          {ptAlias && !isCompact && <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{ptAlias}</p>}
        </div>
      </div>
    </div>
  );

  return targetId ? <Link to={`/card/${encodeURIComponent(targetId)}`}>{content}</Link> : content;
}

export default function CollectionsHub() {
  const navigate = useNavigate();
  const { collectionCode: routeCollectionKey } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('search') || '');
  const [mediaTab, setMediaTab] = useState(() => searchParams.get('media') || 'all');
  const [publisherFilter, setPublisherFilter] = useState('all');
  const [detailQuery, setDetailQuery] = useState('');
  const [metaFilter, setMetaFilter] = useState('all');
  const [subGroupFilter, setSubGroupFilter] = useState('all');
  const [colorFilter, setColorFilter] = useState('all');
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'characters');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const snapshotQuery = useQuery({ queryKey: ['catalog-snapshot-canonical'], queryFn: loadCatalogSnapshot, staleTime: 30_000 });
  const snapshot = snapshotQuery.data || { collections: [], characters: [], items: [], bosses: [] };
  const { collections = [], characters = [], items = [], bosses = [] } = snapshot;
  const forms = useMemo(() => deriveCatalogForms(snapshot), [snapshot]);

  const uniqueCollections = useMemo(
    () => [...collections].map((col) => ({ ...col, _meta: resolveCollectionMeta(col) })).sort(alphaCompare),
    [collections]
  );

  const childCollectionsMap = useMemo(() => {
    const map = new Map();
    for (const col of uniqueCollections) {
      const pid = col.parentCollectionId || col.parent_collection_id;
      if (!pid) continue;
      if (!map.has(pid)) map.set(pid, []);
      map.get(pid).push(col);
    }
    return map;
  }, [uniqueCollections]);

  const matchesTree = (entity, col) => {
    if (!col) return false;
    if (collectionMatches(entity, col)) return true;
    const kids = childCollectionsMap.get(col.id) || [];
    return kids.some((kid) => collectionMatches(entity, kid));
  };

  const formMatchesTree = (form, col) => {
    if (!col) return false;
    if (formMatchesCollection(form, col)) return true;
    const kids = childCollectionsMap.get(col.id) || [];
    return kids.some((kid) => formMatchesCollection(form, kid));
  };

  const selectedCollection = useMemo(() => {
    if (!routeCollectionKey) return null;
    const needle = normalize(decodeURIComponent(routeCollectionKey));
    return uniqueCollections.find((entry) => [entry.id, entry.code, entry.collectionCode, entry.name].filter(Boolean).some((value) => normalize(value) === needle)) || null;
  }, [routeCollectionKey, uniqueCollections]);

  useEffect(() => {
    if (!['characters', 'forms', 'items', 'bosses'].includes(activeTab)) setActiveTab('characters');
  }, [activeTab]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setMetaFilter('all'); setSubGroupFilter('all'); setColorFilter('all');
  }, [routeCollectionKey, activeTab, detailQuery]);

  const countsMap = useMemo(() => {
    const map = new Map();
    for (const collection of uniqueCollections) {
      map.set(collection.id || getName(collection), {
        characters: characters.filter((entity) => matchesTree(entity, collection)).length,
        forms: forms.filter((form) => formMatchesTree(form, collection)).length,
        items: items.filter((entity) => matchesTree(entity, collection)).length,
        bosses: bosses.filter((entity) => matchesTree(entity, collection)).length,
      });
    }
    return map;
  }, [uniqueCollections, characters, forms, items, bosses]);

  const mediaTabCounts = useMemo(() => {
    const counts = { all: uniqueCollections.length };
    for (const c of uniqueCollections) {
      counts[c._meta.tab] = (counts[c._meta.tab] || 0) + 1;
    }
    return counts;
  }, [uniqueCollections]);

  const availablePublishers = useMemo(() => {
    if (mediaTab === 'all') return [];
    const set = new Set();
    for (const c of uniqueCollections) {
      if (c._meta.tab === mediaTab && c._meta.publisher) set.add(c._meta.publisher);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [uniqueCollections, mediaTab]);

  const filteredCollections = useMemo(() => {
    const tokens = normSearch(query).split(/\s+/).filter(Boolean);
    return uniqueCollections.filter((entry) => {
      if (!tokens.length && (entry.parentCollectionId || entry.parent_collection_id)) return false;
      if (mediaTab !== 'all' && entry._meta.tab !== mediaTab) return false;
      if (publisherFilter !== 'all' && entry._meta.publisher !== publisherFilter) return false;
      if (!tokens.length) return true;
      const haystack = normSearch(
        [getName(entry), entry.id, entry.media_type, entry.universe_slug, entry.category, entry._meta.publisher, getSummary(entry)]
          .filter(Boolean)
          .join(' ')
      );
      return tokens.every((token) => haystack.includes(token));
    });
  }, [uniqueCollections, query, mediaTab, publisherFilter]);

  const groupedCollections = useMemo(() => {
    const tabLabels = new Map(CATALOG_TABS.map((t) => [t.id || t.key, t.label]));
    const order = [
      'Animes & Mangás',
      'Games',
      'HQs', 'HQs & Quadrinhos',
      'Animações',
      'Séries & TV', 'Cinema', 'Séries & Cinema',
      'Literatura & Mitologia', 'Literatura, Mitologia & História',
    ];
    const map = new Map();
    for (const col of filteredCollections) {
      const group = col.category || col.media_type || tabLabels.get(col._meta.tab) || 'Outros';
      if (!map.has(group)) map.set(group, []);
      map.get(group).push(col);
    }
    return [...map.entries()].sort(([a], [b]) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, 'pt-BR');
    });
  }, [filteredCollections]);

  const selectedCharacters = useMemo(() => selectedCollection ? characters.filter((entity) => matchesTree(entity, selectedCollection)).sort(alphaCompare) : [], [characters, selectedCollection, childCollectionsMap]);
  const selectedForms = useMemo(() => selectedCollection ? forms.filter((form) => formMatchesTree(form, selectedCollection)).sort(alphaCompare) : [], [forms, selectedCollection, childCollectionsMap]);
  const selectedItems = useMemo(() => selectedCollection ? items.filter((entity) => matchesTree(entity, selectedCollection)).sort(alphaCompare) : [], [items, selectedCollection, childCollectionsMap]);
  const selectedBosses = useMemo(() => selectedCollection ? bosses.filter((entity) => matchesTree(entity, selectedCollection)).sort(alphaCompare) : [], [bosses, selectedCollection, childCollectionsMap]);

  const activeList = activeTab === 'forms' ? selectedForms : activeTab === 'items' ? selectedItems : activeTab === 'bosses' ? selectedBosses : selectedCharacters;

  const metaCategories = useMemo(() => {
    const set = new Set();
    for (const entity of activeList) {
      const cat = entity?.metadata?.category;
      if (cat) set.add(cat);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [activeList]);

  const subGroups = useMemo(() => {
    const set = new Set();
    for (const entity of activeList) {
      const sg = String(entity?.sub_group || entity?.subGroup || '').trim();
      if (sg && sg !== 'Geral') set.add(sg);
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [activeList]);

  const colorTags = useMemo(() => {
    const set = new Set();
    for (const entity of activeList) {
      for (const tg of (Array.isArray(entity?.tags) ? entity.tags : [])) {
        if (String(tg).startsWith('Cor: ')) set.add(String(tg).slice(5));
      }
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [activeList]);

  const COLOR_DOT = { Vermelho:'#ef4444', Azul:'#3b82f6', Amarelo:'#eab308', Preto:'#3f3f46', Rosa:'#ec4899', Verde:'#22c55e', Branco:'#e4e4e7', Dourado:'#f59e0b', Prata:'#94a3b8', Sombra:'#6366f1', Carmesim:'#b91c1c', Roxo:'#a855f7' };

  const visibleList = useMemo(() => {
    const needle = normalize(detailQuery);
    return activeList.filter((entity) => {
      if (metaFilter !== 'all' && entity?.metadata?.category !== metaFilter) return false;
      if (subGroupFilter !== 'all' && (entity?.sub_group || entity?.subGroup) !== subGroupFilter) return false;
      if (colorFilter !== 'all' && !(Array.isArray(entity?.tags) && entity.tags.includes(`Cor: ${colorFilter}`))) return false;
      if (!needle) return true;
      return [getName(entity), entity.baseName, ...(Array.isArray(entity.aliases) ? entity.aliases : []), ...(Array.isArray(entity.tags) ? entity.tags : []), getSummary(entity), entity.rarity, entity.role, entity?.metadata?.category].some((value) => normalize(value).includes(needle));
    });
  }, [activeList, detailQuery, metaFilter, subGroupFilter, colorFilter]);

  const chooseTab = (tab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    next.delete('search');
    setSearchParams(next, { replace: true });
  };

  const chooseMediaTab = (tabId) => {
    setMediaTab(tabId);
    setPublisherFilter('all');
    const next = new URLSearchParams(searchParams);
    if (tabId === 'all') next.delete('media');
    else next.set('media', tabId);
    setSearchParams(next, { replace: true });
  };

  if (snapshotQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto max-w-[1480px] px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-44 animate-pulse rounded-3xl border border-border bg-card" />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {Array.from({ length: 8 }).map((_, index) => <div key={index} className="h-60 animate-pulse rounded-3xl border border-border bg-card" />)}
          </div>
        </main>
      </div>
    );
  }

  if (routeCollectionKey && !selectedCollection) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-5 text-center">
          <Layers className="h-10 w-10 text-muted-foreground/40" />
          <h1 className="mt-4 text-3xl font-black">Coleção não encontrada</h1>
          <p className="mt-3 text-sm text-muted-foreground">Ela pode estar desativada ou ainda não ter sido importada.</p>
          <Link to="/collections" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-black text-primary-foreground">
            <ArrowLeft className="h-4 w-4" /> Voltar às coleções
          </Link>
        </main>
      </div>
    );
  }

  if (!selectedCollection) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Navbar />
        <main className="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-8 sm:px-6 lg:px-8">
          <section className="overflow-hidden rounded-3xl border border-border bg-card/75 p-6 sm:p-8 lg:p-10">
            <div className="grid gap-6 lg:grid-cols-[1fr_minmax(280px,420px)] lg:items-end">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-[.17em] text-primary">Arquivo multiversal</div>
                <h1 className="mt-2 text-3xl font-black tracking-[-.04em] sm:text-5xl">Coleções</h1>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
                  Explore por mídia e editora para navegar entre personagens, formas, itens e bosses sem duplicidade.
                </p>
              </div>
              <label className="relative block">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  aria-label="Buscar coleção"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar coleção, editora ou sinopse..."
                  className="h-12 w-full rounded-2xl border border-border bg-background/80 pl-11 pr-4 text-sm outline-none focus:border-primary/60"
                />
              </label>
            </div>

            <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
              {CATALOG_TABS.map((tab) => {
                const active = mediaTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => chooseMediaTab(tab.id)}
                    className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-extrabold transition ${
                      active
                        ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                        : 'border-border bg-background/70 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                    }`}
                  >
                    {tab.label} <span className="ml-1 opacity-75">({mediaTabCounts[tab.id] || 0})</span>
                  </button>
                );
              })}
            </div>

            {availablePublishers.length > 1 && (
              <div className="mt-3 flex gap-1.5 overflow-x-auto border-t border-border/50 pt-3 pb-1">
                <button
                  type="button"
                  onClick={() => setPublisherFilter('all')}
                  className={`shrink-0 rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${
                    publisherFilter === 'all'
                      ? 'border-secondary bg-secondary/15 text-secondary'
                      : 'border-border/70 bg-background/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Todas editoras / estúdios
                </button>
                {availablePublishers.map((pub) => (
                  <button
                    key={pub}
                    type="button"
                    onClick={() => setPublisherFilter(pub)}
                    className={`shrink-0 rounded-lg border px-3 py-1.5 text-[11px] font-bold transition ${
                      publisherFilter === pub
                        ? 'border-secondary bg-secondary/15 text-secondary'
                        : 'border-border/70 bg-background/50 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {pub}
                  </button>
                ))}
              </div>
            )}
          </section>

          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-xs font-bold text-muted-foreground">{filteredCollections.length} coleções disponíveis</p>
            <Link to="/forms" className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs font-extrabold text-primary hover:bg-primary/10">
              <Sparkles className="h-4 w-4" /> Ver todas as formas
            </Link>
          </div>

          {!groupedCollections.length ? (
            <div className="mt-5 flex min-h-[200px] items-center justify-center rounded-2xl border border-dashed border-border bg-card/45 px-6 text-center text-sm text-muted-foreground">
              Nenhuma coleção encontrada para este filtro.
            </div>
          ) : (
            <div className="mt-5 space-y-8">
              {groupedCollections.map(([publisher, list]) => (
                <section key={publisher}>
                  <div className="mb-3 flex items-center justify-between border-b border-border/60 pb-2">
                    <h2 className="text-xs font-black uppercase tracking-[.16em] text-foreground sm:text-sm">{publisher}</h2>
                    <span className="font-mono text-xs text-muted-foreground">{list.length} {list.length === 1 ? 'coleção' : 'coleções'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                    {list.map((collection) => (
                      <CollectionGridCard
                        key={collection.id || getName(collection)}
                        collection={collection}
                        meta={collection._meta}
                        counts={countsMap.get(collection.id || getName(collection)) || { characters: 0, forms: 0, items: 0, bosses: 0 }}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      </div>
    );
  }

  const cover = selectedCollection.cover_url || selectedCollection.image_url || '';
  const summary = getSummary(selectedCollection);
  const tabs = [
    { id: 'characters', label: 'Personagens', icon: UserRound, count: selectedCharacters.length },
    { id: 'bosses', label: 'Bosses', icon: Swords, count: selectedBosses.length },
    { id: 'items', label: 'Itens', icon: Package, count: selectedItems.length },
    { id: 'forms', label: 'Formas', icon: Sparkles, count: selectedForms.length },
  ];
  const paginatedList = visibleList.slice(0, visibleCount);
  const hasMore = visibleList.length > visibleCount;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-5 sm:px-6 lg:px-8">
        {(() => {
          const pid = selectedCollection.parentCollectionId || selectedCollection.parent_collection_id;
          const parentCol = pid ? uniqueCollections.find((c) => c.id === pid) : null;
          return (
            <button
              type="button"
              onClick={() => navigate(parentCol ? `/collections/${encodeURIComponent(parentCol.id)}` : '/collections')}
              className="mb-4 inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-extrabold text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> {parentCol ? `Voltar para ${getName(parentCol)}` : 'Todas as coleções'}
            </button>
          );
        })()}

        <section className="relative min-h-[290px] overflow-hidden rounded-3xl border border-border bg-card sm:min-h-[340px]">
          <CollectionCover src={cover} name={getName(selectedCollection)} className="absolute inset-0 h-full w-full object-cover object-top" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/65 to-black/20" />
          <div className="relative flex min-h-[290px] max-w-3xl flex-col justify-end p-6 sm:min-h-[340px] sm:p-9">
            <div className="text-xs font-black uppercase tracking-[.18em] text-primary">
              {selectedCollection._meta?.publisher || selectedCollection.category || 'Coleção'}
            </div>
            <h1 className="mt-2 text-3xl font-black tracking-[-.045em] text-white sm:text-5xl">{getName(selectedCollection)}</h1>
            {summary && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">{summary}</p>}
          </div>
        </section>

        {(childCollectionsMap.get(selectedCollection.id) || []).length > 0 && (
          <section className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-black uppercase tracking-[.18em] text-primary">
                Subcoleções ({(childCollectionsMap.get(selectedCollection.id) || []).length})
              </h2>
              <span className="text-[11px] font-semibold text-muted-foreground">Toque em uma série ou navegue por tudo abaixo</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {(childCollectionsMap.get(selectedCollection.id) || []).map((sub) => {
                const sc = countsMap.get(sub.id || getName(sub)) || { characters: 0, forms: 0, items: 0, bosses: 0 };
                const totalSub = sc.characters + sc.items + sc.bosses;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => navigate(`/collections/${encodeURIComponent(sub.id)}`)}
                    className="group relative aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-card text-left transition hover:border-primary/60"
                  >
                    <CollectionCover
                      src={sub.coverUrl || sub.cover_url}
                      name={getName(sub)}
                      className="absolute inset-0 h-full w-full object-cover object-top transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent" />
                    <div className="relative flex h-full flex-col justify-end p-3">
                      <span className="line-clamp-2 text-xs font-black text-white sm:text-sm">{getName(sub)}</span>
                      <span className="mt-0.5 text-[10px] font-bold text-primary">{totalSub} cartas</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="mt-5 rounded-2xl border border-border bg-card p-3 sm:p-4">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {tabs.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                type="button"
                onClick={() => chooseTab(id)}
                className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3.5 text-sm font-extrabold transition ${
                  activeTab === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                <span className="rounded-full bg-black/15 px-2 py-0.5 font-mono text-xs">{count}</span>
              </button>
            ))}
          </div>

          {metaCategories.length > 0 && (
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setMetaFilter('all')}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                  metaFilter === 'all' ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                Todas classes
              </button>
              {metaCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMetaFilter(cat)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${
                    metaFilter === cat ? 'border-primary bg-primary/15 text-primary' : 'border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <label className="relative mt-3 block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              aria-label={`Buscar em ${getName(selectedCollection)}`}
              value={detailQuery}
              onChange={(event) => setDetailQuery(event.target.value)}
              placeholder={`Buscar em ${getName(selectedCollection)}...`}
              className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-sm outline-none focus:border-primary/60"
            />
          </label>
        </section>

        {subGroups.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setSubGroupFilter('all')}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${subGroupFilter === 'all' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card/80 text-muted-foreground hover:text-foreground'}`}>
                Todas as equipes
              </button>
              {subGroups.map((sg) => (
                <button key={sg} type="button" onClick={() => setSubGroupFilter(sg)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-bold transition ${subGroupFilter === sg ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card/80 text-muted-foreground hover:text-foreground'}`}>
                  {sg}
                </button>
              ))}
            </div>
          )}
          {colorTags.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => setColorFilter('all')}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${colorFilter === 'all' ? 'border-primary bg-primary/20 text-foreground' : 'border-border bg-card/70 text-muted-foreground'}`}>
                Todas as cores
              </button>
              {colorTags.map((col) => (
                <button key={col} type="button" onClick={() => setColorFilter(col)}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${colorFilter === col ? 'border-primary bg-primary/20 text-foreground' : 'border-border bg-card/70 text-muted-foreground hover:text-foreground'}`}>
                  <span className="h-2.5 w-2.5 rounded-full border border-white/30" style={{ backgroundColor: COLOR_DOT[col] || '#8b5cf6' }} />
                  {col}
                </button>
              ))}
            </div>
          )}

        <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {paginatedList.map((entity, index) => (
            <AssetCard
              key={entity.id || `${getName(entity)}-${index}`}
              entity={entity}
              kind={activeTab === 'characters' ? 'character' : activeTab === 'forms' ? 'form' : activeTab === 'items' ? 'item' : 'boss'}
            />
          ))}
        </section>

        {hasMore && (
          <div className="mt-6 flex flex-col items-center gap-2">
            <p className="font-mono text-xs text-muted-foreground">
              Exibindo {paginatedList.length} de {visibleList.length}
            </p>
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              className="min-h-11 rounded-xl border border-primary/50 bg-primary/10 px-6 text-xs font-black uppercase tracking-wider text-primary transition hover:bg-primary hover:text-primary-foreground"
            >
              Carregar mais
            </button>
          </div>
        )}

        {!visibleList.length && (
          <div className="mt-5 flex min-h-[200px] items-center justify-center rounded-2xl border border-dashed border-border bg-card/45 px-6 text-center text-sm text-muted-foreground">
            Nenhuma entidade encontrada nesta seção.
          </div>
        )}
      </main>
    </div>
  );
}
