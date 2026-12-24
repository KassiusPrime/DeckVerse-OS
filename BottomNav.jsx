import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Gem, Home, Layers, ShieldCheck, Sparkles, UserRound } from 'lucide-react';

const LINKS = [
  { to: '/', label: 'Início', icon: Home },
  { to: '/collections', label: 'Coleções', icon: Layers },
  { to: '/characters', label: 'Personagens', icon: UserRound },
  { to: '/gacha', label: 'Gacha', icon: Gem },
  { to: '/forms', label: 'Formas', icon: Sparkles },
  { to: '/my-collection', label: 'Acervo', icon: ShieldCheck },
];

export default function BottomNav() {
  const location = useLocation();
  if (['/admin', '/adm', '/login', '/auth/callback'].some((prefix) => location.pathname.startsWith(prefix))) return null;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background shadow-[0_-10px_28px_rgba(0,0,0,0.45)] md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Navegação móvel"
    >
      <div className="mx-auto grid max-w-xl grid-cols-6 gap-0.5 px-1.5 py-1.5">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-0.5 text-[9px] font-bold transition ${
                isActive
                  ? 'bg-primary/15 text-primary ring-1 ring-primary/30'
                  : 'text-foreground/75 hover:bg-muted/60 hover:text-foreground'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            <span className="max-w-full truncate">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
