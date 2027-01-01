import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Gamepad2, Github, Globe, LogIn, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import DeckVerseLogo from './DeckVerseLogo';
import { useAuth } from './AuthContext';

export default function Login() {
  const { isAuthenticated, isLoadingAuth, signInWithProvider, signInWithEmail, signInWithMagicLink, supabaseConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('login');
  const [error, setError] = useState(() => { try { return sessionStorage.getItem('dv_oauth_error') || ''; } catch { return ''; } });
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState('');

  if (isAuthenticated) return <Navigate to="/profile" replace />;

  // dv-oauth-permanent-listener
  useEffect(() => {
    const onOAuthErr = (e) => { setError(String(e?.detail || 'Erro no login OAuth.')); setBusy(''); };
    const onOAuthInfo = (e) => { setInfo(String(e?.detail || '')); };
    window.addEventListener('deckverse:oauth-error', onOAuthErr);
    window.addEventListener('deckverse:oauth-info', onOAuthInfo);
    return () => {
      window.removeEventListener('deckverse:oauth-error', onOAuthErr);
      window.removeEventListener('deckverse:oauth-info', onOAuthInfo);
    };
  }, []);

  useEffect(() => {
    if (!busy || busy === 'email') return undefined;
    const clearBusy = () => setBusy('');
    const onVisible = () => { if (document.visibilityState === 'visible') setBusy(''); };
    const timer = window.setTimeout(clearBusy, 8000);
    window.addEventListener('focus', clearBusy);
    window.addEventListener('deckverse:oauth-closed', clearBusy);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', clearBusy);
      window.removeEventListener('deckverse:oauth-closed', clearBusy);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [busy]);

  const handleOAuth = async (provider, label) => {
    setBusy(provider); setError(''); setInfo('');
    try {
      const data = await signInWithProvider(provider);
      if (!data?.url && !isAuthenticated) {
        setBusy('');
      }
    } catch (err) {
      const msg = String(err?.message || '');
      setError(msg.toLowerCase().includes('not enabled')
        ? `Login com ${label} ainda não foi ativado no painel do Supabase.`
        : msg || `Não foi possível entrar com ${label}.`);
      setBusy('');
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return setError('Informe seu e-mail.');
    setBusy('email'); setError(''); setInfo('');
    try {
      if (mode === 'magic') {
        await signInWithMagicLink(email.trim());
        setInfo('Link mágico enviado! Verifique sua caixa de entrada.');
      } else {
        if (password.length < 6) throw new Error('A senha precisa ter pelo menos 6 caracteres.');
        await signInWithEmail(email.trim(), password, mode === 'signup');
        if (mode === 'signup') setInfo('Conta criada! Verifique seu e-mail se solicitado.');
      }
    } catch (err) {
      setError(err?.message || 'Erro ao autenticar com e-mail.');
    } finally {
      setBusy('');
    }
  };

  const disabled = Boolean(busy) || isLoadingAuth || !supabaseConfigured;

  return (
    <main className="min-h-[100dvh] bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
      <div className="mx-auto flex min-h-[82dvh] w-full max-w-5xl items-center justify-center">
        <section className="grid w-full overflow-hidden rounded-3xl border border-border bg-card shadow-2xl lg:grid-cols-[1.02fr_.98fr]">
          <div className="relative hidden min-h-[560px] overflow-hidden border-r border-border bg-muted/20 p-10 lg:block">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,hsl(var(--primary)/.16),transparent_36%),radial-gradient(circle_at_80%_70%,hsl(var(--secondary)/.12),transparent_34%)]" />
            <div className="relative flex h-full flex-col justify-between">
              <DeckVerseLogo size="lg" showTagline />
              <div>
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary"><Sparkles className="h-7 w-7" /></div>
                <h1 className="max-w-lg text-4xl font-black tracking-[-.045em]">Sua conta, seu acervo, seu progresso.</h1>
                <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground">Entre com Discord, Email, GitHub ou Google. Seu perfil e inventário ficam sincronizados entre Web e APK.</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
            <div className="lg:hidden"><DeckVerseLogo size="md" showTagline={false} /></div>
            <div className="mt-5 lg:mt-0">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.16em] text-primary"><ShieldCheck className="h-4 w-4" /> Conta DeckVerse</div>
              <h2 className="mt-1.5 text-2xl font-black tracking-tight sm:text-3xl">Entrar no DeckVerse OS</h2>
            </div>

            <div className="mt-5 grid gap-2.5">
              <button type="button" onClick={() => handleOAuth('discord', 'Discord')} disabled={disabled}
                className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#5865F2] px-4 text-sm font-black text-white transition hover:brightness-110 disabled:opacity-50">
                <Gamepad2 className="h-5 w-5" /> {busy === 'discord' ? 'Conectando…' : 'Continuar com Discord'} <LogIn className="h-4 w-4" />
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => handleOAuth('github', 'GitHub')} disabled={disabled}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-background/80 px-3 text-sm font-bold text-foreground transition hover:bg-muted disabled:opacity-50">
                  <Github className="h-4 w-4" /> {busy === 'github' ? '…' : 'GitHub'}
                </button>
                <button type="button" onClick={() => handleOAuth('google', 'Google')} disabled={disabled}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-background/80 px-3 text-sm font-bold text-foreground transition hover:bg-muted disabled:opacity-50">
                  <Globe className="h-4 w-4" /> {busy === 'google' ? '…' : 'Google'}
                </button>
              </div>
            </div>

            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" /> ou com e-mail <span className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={handleEmailSubmit} className="grid gap-3">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com"
                className="min-h-12 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary" />
              {mode !== 'magic' && (
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Senha (mín. 6 caracteres)"
                  className="min-h-12 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary" />
              )}
              <button type="submit" disabled={disabled}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-sm font-black text-primary-foreground transition hover:brightness-110 disabled:opacity-50">
                <Mail className="h-4 w-4" />
                {busy === 'email' ? 'Aguarde…' : mode === 'signup' ? 'Criar conta' : mode === 'magic' ? 'Enviar link mágico' : 'Entrar com E-mail'}
              </button>
              <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                <button type="button" onClick={() => setMode(mode === 'signup' ? 'login' : 'signup')} className="underline hover:text-foreground">
                  {mode === 'signup' ? 'Já tenho conta' : 'Criar nova conta'}
                </button>
                <button type="button" onClick={() => setMode(mode === 'magic' ? 'login' : 'magic')} className="underline hover:text-foreground">
                  {mode === 'magic' ? 'Usar senha' : 'Entrar sem senha (link)'}
                </button>
              </div>
            </form>

            {error && <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">{error}</div>}
            {info && <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300">{info}</div>}
          </div>
        </section>
      </div>
    </main>
  );
}
