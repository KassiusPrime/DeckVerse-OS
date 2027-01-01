import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Palette, Globe, Cpu, UserRound, Download, Upload, HelpCircle, ChevronDown, LogOut, ShieldCheck, Type, Vibrate } from 'lucide-react';
import Navbar from '@/Navbar';
import InterfaceStylePanel from './src/components/InterfaceStylePanel';
import ThemeSettingsPanel from './src/components/ThemeSettingsPanel';
import LanguageRegionPanel from './src/components/LanguageRegionPanel';
import { useI18n } from '@/i18n';
import { useToast } from '@/use-toast';
import { useAuth } from '@/AuthContext';
import { db } from '@/deckverseClient';
import { useUiPrefs } from './src/utils/uiPrefs';
import { triggerHaptic } from './src/native/haptics';

const TABS = [
  { id: 'appearance', label: 'Aparência', icon: Palette },
  { id: 'language', label: 'Idioma', icon: Globe },
  { id: 'system', label: 'Sistema', icon: Cpu },
  { id: 'account', label: 'Conta', icon: UserRound },
];

const FONTS = [
  { id: 'orbitron', name: 'Orbitron (Sci-Fi)', css: "'Orbitron', sans-serif" },
  { id: 'firacode', name: 'Fira Code (Tech)', css: "'Fira Code', monospace" },
  { id: 'inter', name: 'Inter (Minimalista)', css: "'Inter', sans-serif" },
];

const FAQ = [
  { q: 'Como atualizar capas e coleções novas no APK?', a: 'Abra Configurações → Aparência ou Sistema e toque em "Sincronizar Catálogo". O cache local é renovado sem desconectar sua conta.' },
  { q: 'Como mudar a visualização dos cards?', a: 'Na aba Aparência escolha um dos 4 presets (Zen, Dossiê, Showcase ou Vitrine) ou personalize posição dos dados e colunas.' },
  { q: 'Posso buscar personagens em português ou inglês?', a: 'Sim. As HQs usam o nome canônico em inglês com aliases multilíngues — digitar "Homem-Aranha", "Peter Parker" ou "Spider-Man" encontra a mesma carta.' },
];

export default function Settings() {
  const { t } = useI18n();
  const { toast } = useToast();
  const auth = useAuth();
  const { user, profile, isAuthenticated, isAdmin } = auth;
  const [prefs, updatePrefs] = useUiPrefs();
  const [tab, setTab] = useState('appearance');
  const [activeFont, setActiveFont] = useState(() => localStorage.getItem('deckverse_font') || 'orbitron');
  const [openFaq, setOpenFaq] = useState(null);
  const importRef = useRef(null);

  const { data: players = [] } = useQuery({ queryKey: ['settings-players'], queryFn: () => db.entities.Player.list(), enabled: !!user });
  const { data: roster = [] } = useQuery({ queryKey: ['settings-roster'], queryFn: () => db.entities.Roster.list('-created_date', 500), enabled: !!user });

  const selectTab = (id) => { triggerHaptic('light'); setTab(id); };

  const applyFont = (fontId) => {
    const f = FONTS.find((x) => x.id === fontId);
    if (!f) return;
    document.documentElement.style.setProperty('--font-heading', f.css);
    setActiveFont(fontId);
    localStorage.setItem('deckverse_font', fontId);
    triggerHaptic('light');
    toast({ title: `Fonte "${f.name}" aplicada.` });
  };

  const handleExportBackup = () => {
    const player = players.find((p) => p.created_by === user?.email);
    const myRoster = roster.filter((r) => r.player_discord_id === (player?.discord_id || user?.email));
    const backup = { version_id: '2.1', exported_at: new Date().toISOString(), email: user?.email, wallet: { gems: player?.gems || 0, gold: player?.gold || 0 }, inventory: myRoster, settings: { font: activeFont, lang: localStorage.getItem('deckverse_lang'), uiPrefs: prefs } };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `deckverse_backup_${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.json`; a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Backup JSON exportado.' });
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result);
        if (!data.version_id) throw new Error('invalid');
        if (data.settings?.font) applyFont(data.settings.font);
        if (data.settings?.uiPrefs) updatePrefs(data.settings.uiPrefs);
        toast({ title: `Preferências do backup v${data.version_id} restauradas.` });
      } catch {
        toast({ title: 'Arquivo JSON inválido.', variant: 'destructive' });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="dv-screen bg-background text-foreground">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-3 py-5 sm:px-6 sm:py-8">
        <div className="mb-5">
          <div className="text-[11px] font-black uppercase tracking-[.16em] text-primary">DECKVERSE OS</div>
          <h1 className="mt-0.5 text-2xl font-black tracking-tight sm:text-3xl">{t('settings_title')}</h1>
        </div>

        <div className="mb-6 grid grid-cols-4 gap-1.5 rounded-2xl border border-border bg-card/70 p-1.5">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button key={id} type="button" onClick={() => selectTab(id)}
                className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-black transition sm:flex-row sm:gap-2 sm:text-xs ${active ? 'bg-primary text-primary-foreground shadow' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'}`}>
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'appearance' && (
          <div className="space-y-5">
            <InterfaceStylePanel />
            <section className="rounded-2xl border border-border bg-card/80 p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-[.14em] text-primary"><Type className="h-4 w-4" /> Tipografia</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {FONTS.map((f) => (
                  <button key={f.id} type="button" onClick={() => applyFont(f.id)}
                    className={`min-h-11 rounded-xl border px-3 py-2 text-left transition ${activeFont === f.id ? 'border-primary bg-primary/15 text-foreground' : 'border-border/70 bg-background/60 text-muted-foreground hover:border-primary/40'}`}>
                    <div className="text-xs font-black">{f.name}</div>
                  </button>
                ))}
              </div>
            </section>
            <ThemeSettingsPanel />
          </div>
        )}

        {tab === 'language' && (
          <LanguageRegionPanel onChanged={(code) => toast({ title: `Idioma alterado para ${code}` })} />
        )}

        {tab === 'system' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-border bg-card/80 p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-[.14em] text-primary"><Vibrate className="h-4 w-4" /> Experiência Mobile & APK</div>
              <div className="grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => { updatePrefs({ hapticsEnabled: !prefs.hapticsEnabled }); triggerHaptic('medium'); }}
                  className="flex min-h-12 items-center justify-between rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5 text-left">
                  <div><div className="text-xs font-bold">Feedback Háptico</div><div className="text-[11px] text-muted-foreground">Vibração leve em toques e Gacha</div></div>
                  <span className={`text-xs font-black ${prefs.hapticsEnabled ? 'text-primary' : 'text-muted-foreground'}`}>{prefs.hapticsEnabled ? 'ATIVO' : 'OFF'}</span>
                </button>
                <button type="button" onClick={() => updatePrefs({ reduceMotion: !prefs.reduceMotion })}
                  className="flex min-h-12 items-center justify-between rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5 text-left">
                  <div><div className="text-xs font-bold">Modo Performance</div><div className="text-[11px] text-muted-foreground">Reduz animações e transições</div></div>
                  <span className={`text-xs font-black ${prefs.reduceMotion ? 'text-primary' : 'text-muted-foreground'}`}>{prefs.reduceMotion ? 'ATIVO' : 'OFF'}</span>
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card/80 p-4 sm:p-5">
              <div className="mb-3 text-xs font-black uppercase tracking-[.14em] text-primary">Backup & Restauração Local</div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleExportBackup} className="flex min-h-11 items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 text-xs font-black text-primary hover:bg-primary/20"><Download className="h-4 w-4" /> Exportar JSON</button>
                <button type="button" onClick={() => importRef.current?.click()} className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-background/70 px-4 text-xs font-black text-foreground hover:border-primary/40"><Upload className="h-4 w-4" /> Restaurar Preferências</button>
                <input ref={importRef} type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
              </div>
            </section>
          </div>
        )}

        {tab === 'account' && (
          <div className="space-y-4">
            <section className="rounded-2xl border border-border bg-card/80 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-black uppercase tracking-[.14em] text-primary">Sessão Atual</div>
                  <div className="mt-1 text-base font-black">{isAuthenticated ? (profile?.display_name || user?.email || 'Usuário conectado') : 'Visitante (não autenticado)'}</div>
                  <div className="text-xs text-muted-foreground">Versão do App: {import.meta.env.VITE_APP_VERSION || 'Web / PWA'}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {isAdmin && <Link to="/admin" className="flex min-h-10 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 text-xs font-black text-primary"><ShieldCheck className="h-4 w-4" /> Painel Admin</Link>}
                  {isAuthenticated ? (
                    <button type="button" onClick={() => (auth.signOut || auth.logout)?.()} className="flex min-h-10 items-center gap-1.5 rounded-xl border border-destructive/40 bg-destructive/10 px-3 text-xs font-black text-destructive"><LogOut className="h-4 w-4" /> Sair</button>
                  ) : (
                    <Link to="/login" className="flex min-h-10 items-center rounded-xl bg-primary px-4 text-xs font-black text-primary-foreground">Entrar</Link>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card/80 p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-[.14em] text-primary"><HelpCircle className="h-4 w-4" /> Ajuda Rápida</div>
              <div className="space-y-2">
                {FAQ.map((item, i) => (
                  <div key={i} className="rounded-xl border border-border/70 bg-background/60">
                    <button type="button" onClick={() => setOpenFaq(openFaq === i ? null : i)} className="flex min-h-11 w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-bold">
                      <span>{item.q}</span>
                      <ChevronDown className={`h-4 w-4 shrink-0 transition ${openFaq === i ? 'rotate-180 text-primary' : 'text-muted-foreground'}`} />
                    </button>
                    {openFaq === i && <p className="border-t border-border/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">{item.a}</p>}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
