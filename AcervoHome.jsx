import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Loader2, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from './Navbar';
import getAcervoCollections from './services/acervo/useCases/getAcervoCollections.js';
import { CATALOG_TABS, resolveCollectionMeta } from './src/data/catalogTaxonomy.js';

export default function AcervoHome() {
  const [collections, setCollections] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    getAcervoCollections().then((data) => {
      if (alive) setCollections(data || []);
    }).catch((err) => {
      if (alive) setError(err?.message || 'Falha ao carregar as coleções.');
    }).finally(() => {
      if (alive) setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const enriched = useMemo(
    () => collections.map((col) => ({ ...col, _meta: resolveCollectionMeta(col) })),
    [collections]
  );

  const tabCounts = useMemo(() => {
    const counts = { all: enriched.length };
    for (const c of enriched) counts[c._meta.tab] = (counts[c._meta.tab] || 0) + 1;
    return counts;
  }, [enriched]);

  const grouped = useMemo(() => {
    const list = activeTab === 'all' ? enriched : enriched.filter((c) => c._meta.tab === activeTab);
    const map = new Map();
    for (const c of list) {
      const pub = c._meta.publisher || 'Outros';
      if (!map.has(pub)) map.set(pub, []);
      map.get(pub).push(c);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
      .map(([publisher, items]) => [publisher, items.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'))]);
  }, [enriched, activeTab]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background px-4 pb-24 pt-6 text-foreground sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1500px]">
          <header className="mb-6">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[.16em] text-primary">
              <BookOpen className="h-4 w-4" />DeckVerse · Acervo
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black tracking-tight">Acervo</h1>
                <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">
                  Navegue por mídia e editora para gerenciar coleções, bosses, personagens, formas e itens.
                </p>
              </div>
              <Link to="/acervo/importar" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-black text-primary-foreground">
                <Upload className="h-4 w-4" />Adicionar coleção
              </Link>
            </div>

            {!loading && !error && collections.length > 0 && (
              <div className="mt-5 flex gap-2 overflow-x-auto pb-2">
                {CATALOG_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                          : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'
                      }`}
                    >
                      {tab.label} <span className="ml-1 opacity-75">({tabCounts[tab.id] || 0})</span>
                    </button>
                  );
                })}
              </div>
            )}
          </header>

          {loading && <div className="flex min-h-48 items-center justify-center rounded-3xl border border-border bg-card"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
          {!loading && error && <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">{error}</div>}
          {!loading && !error && !grouped.length && <div className="rounded-3xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">Nenhuma coleção encontrada nesta aba.</div>}

          {!loading && !error && grouped.length > 0 && (
            <div className="space-y-8">
              {grouped.map(([publisher, items]) => (
                <section key={publisher}>
                  <div className="mb-3 flex items-center justify-between border-b border-border/60 pb-2">
                    <h2 className="text-sm font-black uppercase tracking-[.14em] text-foreground">{publisher}</h2>
                    <span className="font-mono text-xs text-muted-foreground">{items.length} coleções</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                    {items.map((collection) => {
                      const cover = collection.cover_url || collection.image_url;
                      const summary = collection.synopsis || collection.description;
                      return (
                        <Link
                          key={collection.id}
                          to={`/acervo/${encodeURIComponent(collection.id)}`}
                          className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-xl"
                        >
                          <div className="relative aspect-[2/3] overflow-hidden bg-muted">
                            {cover ? (
                              <img
                                src={cover}
                                alt={collection.name}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-xs font-black uppercase tracking-[.15em] text-muted-foreground">Sem capa</div>
                            )}
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-card via-card/40 to-transparent" />
                          </div>
                          <div className="flex flex-1 items-start justify-between gap-3 p-4">
                            <div className="min-w-0">
                              <h3 className="truncate text-base font-black text-foreground">{collection.name}</h3>
                              <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">{collection.id}</p>
                              {summary && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{summary}</p>}
                            </div>
                            <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-primary transition group-hover:translate-x-1" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
