'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useGameStore } from '@/lib/store';
import type { Role } from '@/types';
import clsx from 'clsx';

interface NavItem { href: string; icon: string; label: string; }

const NAV_ITEMS: Record<Exclude<Role, 'DISPLAY'>, NavItem[]> = {
  ADMIN: [
    { href: '/admin',           icon: 'strategy',   label: 'War Room'  },
    { href: '/admin/teams',     icon: 'groups',     label: 'Factions'  },
    { href: '/admin/events',    icon: 'history_edu',label: 'Decrees'   },
    { href: '/admin/alliances', icon: 'handshake',  label: 'Diplomacy' },
    { href: '/display',         icon: 'tv',         label: 'Display'   },
  ],
  JUDGE: [
    { href: '/judge',        icon: 'gavel',      label: 'Council'  },
    { href: '/judge/scores', icon: 'scoreboard', label: 'Archives' },
  ],
};

const ROLE_META: Record<Exclude<Role, 'DISPLAY'>, { title: string; sub: string; icon: string }> = {
  ADMIN: { title: 'High Command', sub: 'Game Master', icon: 'security'  },
  JUDGE: { title: 'Elder Council', sub: 'Judge Panel', icon: 'balance'  },
};

export function SideNavBar({ role }: { role: Exclude<Role, 'DISPLAY'> }) {
  const pathname = usePathname();
  const router = useRouter();
  const { clearAuth } = useGameStore();

  const items = NAV_ITEMS[role];
  const meta  = ROLE_META[role];

  const isActive = (href: string) =>
    href === '/admin' || href === '/judge'
      ? pathname === href
      : pathname.startsWith(href);

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-full flex flex-col pt-24 pb-8 bg-slate-900/60 backdrop-blur-2xl w-64 shadow-[40px_0_40px_0_rgba(216,227,244,0.06)] z-40 border-r border-outline-variant/20">
      {/* Identity */}
      <div className="px-6 mb-8 flex items-center gap-4">
        <div className="w-12 h-12 bg-surface-container-high border border-outline-variant flex items-center justify-center">
          <span className="material-symbols-outlined text-[#e5c483]">{meta.icon}</span>
        </div>
        <div>
          <h2 className="text-lg font-headline text-[#e5c483]">{meta.title}</h2>
          <p className="text-xs text-on-surface-variant font-label tracking-widest uppercase">{meta.sub}</p>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 flex flex-col gap-1 px-4">
        {items.map((item) => (
          <Link key={item.href} href={item.href}
            className={clsx(
              'flex items-center gap-3 px-4 py-3 font-label text-xs font-bold uppercase tracking-widest transition-all duration-200',
              isActive(item.href)
                ? 'text-[#e5c483] bg-slate-800/40 border-l-4 border-[#e5c483] translate-x-1'
                : 'text-slate-500 hover:bg-slate-800/20 hover:text-[#e5c483]'
            )}>
            <span className="material-symbols-outlined text-xl">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-6 mt-auto flex flex-col gap-3">
        <button onClick={handleLogout}
          className="w-full btn-gold text-[#402d00] font-bold uppercase tracking-widest py-3 text-xs flex items-center justify-center gap-2">
          <span className="material-symbols-outlined text-sm">logout</span>
          Withdraw
        </button>
      </div>
    </aside>
  );
}
