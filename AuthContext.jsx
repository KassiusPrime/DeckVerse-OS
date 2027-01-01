import { initNativeShell, isNativeApk, NATIVE_REDIRECT, openNativeOAuth } from "./src/native/capacitorBridge.js";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getPublicSiteUrl, getSupabaseBrowserClient, isSupabaseConfigured } from './services/supabase/client.js';
import { getMyProfile } from './services/supabase/profileService.js';

const AuthContext = createContext(null);
const BLOCKED_STATUSES = new Set(['suspended', 'banned']);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  const hydrate = useCallback(async (nextSession = null) => {
    if (!isSupabaseConfigured()) {
      setSession(null); setUser(null); setProfile(null); setIsLoadingAuth(false); return;
    }
    const supabase = getSupabaseBrowserClient();
    const resolvedSession = nextSession ?? (await supabase.auth.getSession()).data.session;
    setSession(resolvedSession || null); setUser(resolvedSession?.user || null);
    if (resolvedSession?.user) {
      try { setProfile(await Promise.race([getMyProfile(), new Promise((_, rej) => window.setTimeout(() => rej(new Error('profile_timeout')), 6000))])); }
      catch (error) { console.warn('[DeckVerse Auth] profile hydration failed', error); setProfile(null); }
    } else setProfile(null);
    setIsLoadingAuth(false);
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!isSupabaseConfigured()) { setIsLoadingAuth(false); return undefined; }
    const supabase = getSupabaseBrowserClient();
    const cleanupNative = initNativeShell(supabase);
    const bootGuard = window.setTimeout(() => { if (mounted) setIsLoadingAuth(false); }, 6000);
    hydrate().catch((error) => { if (!mounted) return; setAuthError({ type: 'auth_boot_failed', message: error?.message || 'Falha ao carregar a sessão.' }); setIsLoadingAuth(false); });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      window.setTimeout(() => {
        hydrate(nextSession).catch((error) => {
          if (!mounted) return;
          console.warn('[DeckVerse Auth] session hydration failed', error);
          setAuthError({ type: 'auth_boot_failed', message: error?.message || 'Falha ao atualizar a sessão.' });
          setIsLoadingAuth(false);
        });
      }, 0);
    });
    return () => { mounted = false; window.clearTimeout(bootGuard); cleanupNative?.(); data?.subscription?.unsubscribe?.(); };
  }, [hydrate]);

  const getRedirectUrl = () => (isNativeApk() ? NATIVE_REDIRECT : `${getPublicSiteUrl()}/auth/callback`);

  const signInWithProvider = useCallback(async (provider) => {
    if (!isSupabaseConfigured()) throw new Error('SUPABASE_NOT_CONFIGURED');
    const supabase = getSupabaseBrowserClient();
    const native = isNativeApk();
    const opts = { redirectTo: getRedirectUrl(), skipBrowserRedirect: native };
    if (provider === 'discord') opts.scopes = 'identify email';
    const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: opts });
    if (error) throw error;
    if (native && data?.url) await openNativeOAuth(data.url);
    return data;
  }, []);

  const signInWithDiscord = useCallback(() => signInWithProvider('discord'), [signInWithProvider]);

  const signInWithEmail = useCallback(async (email, password, isSignUp = false) => {
    if (!isSupabaseConfigured()) throw new Error('SUPABASE_NOT_CONFIGURED');
    const supabase = getSupabaseBrowserClient();
    const fn = isSignUp
      ? supabase.auth.signUp({ email, password, options: { emailRedirectTo: getRedirectUrl() } })
      : supabase.auth.signInWithPassword({ email, password });
    const { data, error } = await fn;
    if (error) throw error;
    return data;
  }, []);

  const signInWithMagicLink = useCallback(async (email) => {
    if (!isSupabaseConfigured()) throw new Error('SUPABASE_NOT_CONFIGURED');
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: getRedirectUrl() } });
    if (error) throw error;
    return data;
  }, []);

  const logout = useCallback(async () => {
    if (isSupabaseConfigured()) { const { error } = await getSupabaseBrowserClient().auth.signOut(); if (error) throw error; }
    setSession(null); setUser(null); setProfile(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user || !isSupabaseConfigured()) return null;
    const next = await getMyProfile(); setProfile(next); return next;
  }, [user]);

  const isAuthenticated = Boolean(session?.user);
  const accountStatus = profile?.status || 'active';
  const isAccountBlocked = BLOCKED_STATUSES.has(accountStatus);
  const isAdmin = isAuthenticated && profile?.role === 'admin' && accountStatus === 'active';

  const value = useMemo(() => ({ session, user, profile, accountStatus, isAccountBlocked, isAuthenticated, isAdmin, isLoadingAuth, isLoadingPublicSettings: false, authError, supabaseConfigured: isSupabaseConfigured(), signInWithDiscord, signInWithProvider, signInWithEmail, signInWithMagicLink, logout, refreshProfile, navigateToLogin: () => { window.location.assign('/login'); }, checkAppState: hydrate }), [session, user, profile, accountStatus, isAccountBlocked, isAuthenticated, isAdmin, isLoadingAuth, authError, signInWithDiscord, signInWithProvider, signInWithEmail, signInWithMagicLink, logout, refreshProfile, hydrate]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context) return context;
  return { session: null, user: null, profile: null, accountStatus: 'active', isAccountBlocked: false, isAuthenticated: false, isAdmin: false, isLoadingAuth: false, isLoadingPublicSettings: false, authError: null, supabaseConfigured: false, signInWithDiscord: async () => {}, logout: async () => {}, refreshProfile: async () => null, navigateToLogin: () => {}, checkAppState: async () => {} };
};
export default AuthContext;
