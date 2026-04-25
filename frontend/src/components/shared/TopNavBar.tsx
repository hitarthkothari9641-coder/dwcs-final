'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useGameStore } from '@/lib/store';
import { PHASE_LABELS, type Role } from '@/types';
import clsx from 'clsx';

interface NavLink { href: string; label: string; }

const ROLE_LINKS: Record<Exclude<Role, 'DISPLAY'>, NavLink[]> = {
  ADMIN: [
    { href: '/admin',           label: 'Command'  },
    { href: '/admin/teams',     label: 'Factions' },
    { href: '/admin/events',    label: 'Decrees'  },
    { href: '/admin/alliances', label: 'Diplomacy'},
  ],
  JUDGE: [
    { href: '/judge',        label: 'Council'  },
    { href: '/judge/scores', label: 'Archives' },
  ],
};

interface TopNavBarProps {
  role?: Role;
  activeTab?: string;
}

export function TopNavBar({ role }: TopNavBarProps) {
  const { user, gameState, isConnected } = useGameStore();
  const links = role && role !== 'DISPLAY' ? ROLE_LINKS[role] : [];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-8 h-20 bg-[#09141f] border-b-2 border-[#e5c483]/20 shadow-[0_4px_20px_rgba(0,0,0,0.8)]">
      {/* Logo + title */}
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 relative flex-shrink-0">
          <Image src="/logo.png" alt="Gavel & Globe" fill className="object-contain" />
        </div>
        <div>
          <span className="text-[#e5c483] font-headline tracking-widest uppercase font-bold text-lg block leading-none">
            The Sovereign Command
          </span>
          {gameState && (
            <span className="text-[#d0c5b5] text-xs tracking-widest uppercase">
              {PHASE_LABELS[gameState.gamePhase]} · Round {gameState.currentRound}
            </span>
          )}
        </div>
      </div>

      {/* Nav links */}
      {links.length > 0 && (
        <nav className="hidden md:flex items-center gap-1 font-headline tracking-widest uppercase text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className="px-4 py-2 text-[#d8e3f4]/60 hover:text-[#d8e3f4] hover:bg-[#e5c483]/10 transition-colors duration-200">
              {l.label}
            </Link>
          ))}
        </nav>
      )}

      {/* Connection status + user */}
      <div className="flex items-center gap-4">
        <div className={clsx(
          'flex items-center gap-2 text-xs uppercase tracking-widest',
          isConnected ? 'text-[#3A6B5D]' : 'text-[#8B1E2D]'
        )}>
          <span className={clsx(
            'w-2 h-2 rounded-full',
            isConnected ? 'bg-[#3A6B5D] animate-pulse' : 'bg-[#8B1E2D]'
          )} />
          {isConnected ? 'Live' : 'Offline'}
        </div>
        {user && (
          <div className="flex items-center gap-2 bg-surface-container border border-outline-variant px-3 py-1.5">
            <span className="material-symbols-outlined text-[#e5c483] text-sm">shield</span>
            <span className="text-xs font-label uppercase tracking-widest text-on-surface-variant">
              {user.name}
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
