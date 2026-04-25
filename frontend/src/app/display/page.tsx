'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useGameStore } from '@/lib/store';
import { scoresApi } from '@/lib/api';
import { LiveClock } from '@/components/shared/LiveClock';
import { LeaderboardEntry, GameEvent, GameState, HOUSE_NAMES, HOUSE_COLORS, EVENT_LABELS } from '@/types';
import { sanitizeDynastySymbol } from '@/lib/dynastySymbols';
import clsx from 'clsx';

// ─── Leaderboard Screen ───────────────────────────────────────────────────────
function LeaderboardScreen({ leaderboard, gameState }: { leaderboard: LeaderboardEntry[]; gameState: GameState | null }) {
  const prevRef = useRef<LeaderboardEntry[]>([]);
  const [animating, setAnimating] = useState<Set<string>>(new Set());

  useEffect(() => {
    const changed = new Set<string>();
    leaderboard.forEach((entry, i) => {
      const prevIdx = prevRef.current.findIndex(p => p.id === entry.id);
      if (prevIdx !== -1 && prevIdx !== i) changed.add(entry.id);
    });
    if (changed.size > 0) {
      setAnimating(changed);
      setTimeout(() => setAnimating(new Set()), 700);
    }
    prevRef.current = leaderboard;
  }, [leaderboard]);

  return (
    <div className="h-screen flex flex-col bg-surface relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 opacity-[0.015]" style={{
        backgroundImage: 'linear-gradient(#d8e3f4 1px, transparent 1px), linear-gradient(90deg, #d8e3f4 1px, transparent 1px)',
        backgroundSize: '60px 60px'
      }} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(229,196,131,0.04)_0%,transparent_60%)]" />

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-12 h-20 border-b border-[#e5c483]/10 bg-surface/80 backdrop-blur-sm flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 relative">
            <Image src="/logo.png" alt="logo" fill className="object-contain" />
          </div>
          <div>
            <p className="font-headline text-[#e5c483] tracking-widest uppercase text-lg">Dynasty Wars: Multiverse Dominion</p>
            <p className="text-xs text-outline uppercase tracking-widest">
              {gameState ? `Round ${gameState.currentRound} · ${gameState.gamePhase.replace('_',' ')}` : 'Live Event'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#3A6B5D] rounded-full animate-pulse" />
            <span className="text-xs uppercase tracking-widest text-[#3A6B5D]">Live</span>
          </div>
          <LiveClock className="text-xs text-outline uppercase tracking-widest font-label" />
        </div>
      </div>

      {/* Main leaderboard */}
      <div className="flex-1 flex flex-col px-12 py-8 gap-3 overflow-hidden">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-headline text-2xl text-[#e5c483] uppercase tracking-widest">Imperial Standings</h2>
          <p className="text-xs text-outline uppercase tracking-widest">{leaderboard.length} Dynasties</p>
        </div>

        <div className="space-y-3 overflow-y-auto flex-1">
          {leaderboard.map((entry, i) => {
            const isTop3 = i < 3;
            const rankColors = ['text-[#e5c483]', 'text-[#d0c5b5]', 'text-[#5A4632]'];
            const houseColor = HOUSE_COLORS[entry.house];
            const maxScore = leaderboard[0]?.avgScore || 1;
            const barPct = Math.max(5, Math.round((entry.avgScore / maxScore) * 100));
            const isMoving = animating.has(entry.id);

            return (
              <div key={entry.id}
                className={clsx(
                  'flex items-center gap-4 relative transition-all duration-500 rank-item',
                  isMoving && 'animate-score-flash',
                  entry.status === 'ELIMINATED' && 'opacity-40'
                )}>
                {/* Rank */}
                <div className={clsx('text-2xl font-headline w-10 text-center flex-shrink-0', isTop3 ? rankColors[i] : 'text-outline')}>
                  {i < 3 ? ['👑', '⚔️', '🧠'][i] : <span className="text-sm">{i+1}</span>}
                </div>

                {/* Card */}
                <div className={clsx(
                  'flex-1 bg-surface-container border relative overflow-hidden',
                  isTop3 ? 'border-[#e5c483]/30 py-4 px-5' : 'border-outline-variant/30 py-3 px-5'
                )}>
                  {/* House color left bar */}
                  <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: houseColor }} />

                  <div className="flex items-center gap-4">
                    {/* Dynasty icon */}
                    <span className={clsx('material-symbols-outlined flex-shrink-0', isTop3 ? 'text-2xl' : 'text-lg')}
                      style={{ color: houseColor }}>
                      {sanitizeDynastySymbol(entry.dynastySymbol)}
                    </span>

                    {/* Name + house */}
                    <div className="flex-1 min-w-0">
                      <p className={clsx('font-headline truncate', isTop3 ? 'text-xl text-on-surface' : 'text-base text-on-surface')}>
                        {entry.name}
                      </p>
                      <p className="text-xs text-outline uppercase tracking-widest">{HOUSE_NAMES[entry.house]}</p>
                    </div>

                    {/* Score bar */}
                    <div className="flex-1 hidden lg:block">
                      <div className="h-1.5 bg-surface-container-high">
                        <div className="h-full score-bar" style={{ width: `${barPct}%`, backgroundColor: houseColor }} />
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-6 flex-shrink-0">
                      <div className="text-center">
                        <p className={clsx('font-headline', isTop3 ? 'text-3xl text-[#e5c483]' : 'text-xl text-[#e5c483]')}>
                          {entry.avgScore}
                        </p>
                        <p className="text-[10px] text-outline uppercase tracking-widest">score</p>
                      </div>
                      <div className="text-center">
                        <p className="text-base font-headline text-on-surface-variant">+{entry.influence}</p>
                        <p className="text-[10px] text-outline uppercase tracking-widest">influence</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* House breakdown footer */}
      <div className="relative z-10 flex border-t border-[#e5c483]/10 bg-surface/80 flex-shrink-0">
        {(['A','B','C','D'] as const).map(house => {
          const houseTeams = leaderboard.filter(t => t.house === house);
          const leader = houseTeams[0];
          return (
            <div key={house} className="flex-1 px-6 py-4 border-r border-[#e5c483]/10 last:border-0">
              <p className="text-[10px] uppercase tracking-widest" style={{ color: HOUSE_COLORS[house] }}>
                {HOUSE_NAMES[house]}
              </p>
              <p className="text-sm font-headline text-on-surface mt-0.5 truncate">
                {leader?.name ?? '—'}
              </p>
              <p className="text-xs text-outline">{leader?.avgScore ?? 0} pts</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Raven Event Screen ───────────────────────────────────────────────────────
function RavenEventScreen({ event }: { event: GameEvent }) {
  return (
    <div className="h-screen flex items-center justify-center parchment-bg relative overflow-hidden animate-fade-in">
      {/* Scroll edge decorations */}
      <div className="absolute top-0 left-0 right-0 h-16" style={{ background: 'linear-gradient(to bottom,rgba(32,27,15,0.5),transparent)' }} />
      <div className="absolute bottom-0 left-0 right-0 h-16" style={{ background: 'linear-gradient(to top,rgba(32,27,15,0.5),transparent)' }} />

      <div className="relative z-10 max-w-3xl mx-auto px-12 text-center animate-scroll-unfurl origin-top">
        {/* Seal icon */}
        <div className="flex justify-center mb-8">
          <div className="w-20 h-20 bg-[#402d00] border-4 border-[#5A4632] flex items-center justify-center">
            <span className="material-symbols-outlined text-[#e5c483] text-4xl">mail</span>
          </div>
        </div>

        <p className="font-headline text-[#5A4632] text-sm uppercase tracking-[0.3em] mb-4">
          A Royal Raven Arrives…
        </p>

        <div className="border-t-2 border-b-2 border-[#5A4632]/40 py-8 my-6">
          <p className="font-headline text-4xl lg:text-5xl text-[#201b0f] leading-tight">{event.message}</p>
        </div>

        {event.targets.length > 0 && (
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <p className="text-xs text-[#5A4632] uppercase tracking-widest w-full mb-1">Addressed To:</p>
            {event.targets.map(t => (
              <span key={t.team.id} className="border border-[#5A4632] px-3 py-1 text-sm font-label text-[#201b0f] uppercase tracking-widest">
                {t.team.name}
              </span>
            ))}
          </div>
        )}

        <p className="text-xs text-[#5A4632]/60 uppercase tracking-widest mt-10">
          Dynasty Wars · Round {event.round}
        </p>
      </div>
    </div>
  );
}

// ─── Crisis Screen ────────────────────────────────────────────────────────────
function CrisisScreen({ event }: { event: GameEvent }) {
  return (
    <div className="h-screen flex items-center justify-center bg-surface relative overflow-hidden animate-fade-in crisis-border border-4">
      {/* Red glow radial */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,30,45,0.15)_0%,transparent_70%)]" />

      {/* Flashing top/bottom bars */}
      <div className="absolute top-0 left-0 right-0 h-2 bg-[#8B1E2D] animate-pulse" />
      <div className="absolute bottom-0 left-0 right-0 h-2 bg-[#8B1E2D] animate-pulse" />

      <div className="relative z-10 text-center max-w-3xl mx-auto px-12">
        <div className="flex justify-center mb-8">
          <div className="w-24 h-24 bg-[#8B1E2D]/20 border-2 border-[#8B1E2D] flex items-center justify-center animate-pulse">
            <span className="material-symbols-outlined text-[#8B1E2D] text-5xl">warning</span>
          </div>
        </div>

        <p className="font-headline text-[#8B1E2D] text-sm uppercase tracking-[0.4em] mb-4 animate-pulse">
          ⚠ Crisis Alert ⚠
        </p>

        <h2 className="font-headline text-5xl lg:text-6xl text-on-surface leading-tight mb-6">
          {event.message}
        </h2>

        {event.targets.length > 0 && (
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {event.targets.map(t => (
              <span key={t.team.id} className="border-2 border-[#8B1E2D] px-4 py-2 text-sm font-headline text-[#8B1E2D] uppercase tracking-widest">
                {t.team.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Final Round Screen ───────────────────────────────────────────────────────
function FinalRoundScreen({ leaderboard }: { leaderboard: LeaderboardEntry[] }) {
  const top4 = leaderboard.filter(t => t.status !== 'ELIMINATED').slice(0, 4);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  // Auto-reveal one by one from last to first
  useEffect(() => {
    const order = [3, 2, 1, 0];
    order.forEach((idx, i) => {
      setTimeout(() => setRevealed(prev => new Set([...prev, idx])), (i + 1) * 2500);
    });
  }, []);

  return (
    <div className="h-screen flex flex-col bg-[#040f1a] relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(229,196,131,0.06)_0%,transparent_60%)]" />
      <div className="absolute inset-0 opacity-[0.01]" style={{
        backgroundImage: 'linear-gradient(#d8e3f4 1px, transparent 1px), linear-gradient(90deg, #d8e3f4 1px, transparent 1px)',
        backgroundSize: '80px 80px'
      }} />

      {/* Header */}
      <div className="relative z-10 flex flex-col items-center justify-center pt-12 pb-8">
        <p className="font-headline text-[#e5c483] text-xs uppercase tracking-[0.5em] mb-4 animate-pulse">
          The Final Reckoning
        </p>
        <h1 className="font-headline text-6xl lg:text-7xl text-on-surface text-center tracking-tight">
          Only Four Remain
        </h1>
        <div className="w-32 h-[2px] bg-[#e5c483]/40 mt-6" />
      </div>

      {/* Top 4 cards */}
      <div className="flex-1 flex items-center justify-center px-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-5xl">
          {top4.map((entry, i) => (
            <div key={entry.id}
              className={clsx(
                'border-2 p-6 flex flex-col items-center text-center transition-all duration-700 relative',
                revealed.has(i)
                  ? i === 0 ? 'border-[#e5c483] bg-[#e5c483]/5 shadow-gold-glow animate-fade-in' : 'border-outline-variant bg-surface-container animate-fade-in'
                  : 'border-outline-variant/20 bg-surface-container opacity-30'
              )}>
              {i === 0 && revealed.has(0) && (
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#e5c483] px-3 py-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#402d00]">Champion</span>
                </div>
              )}
              <div className="w-16 h-16 border-2 flex items-center justify-center mb-4"
                style={{ borderColor: revealed.has(i) ? HOUSE_COLORS[entry.house] : 'rgba(77,70,58,0.3)' }}>
                <span className="material-symbols-outlined text-3xl"
                  style={{ color: revealed.has(i) ? HOUSE_COLORS[entry.house] : '#4d463a' }}>
                  {sanitizeDynastySymbol(entry.dynastySymbol)}
                </span>
              </div>
              {revealed.has(i) ? (
                <>
                  <p className="font-headline text-xl text-on-surface mb-1">{entry.name}</p>
                  <p className="text-xs text-outline uppercase tracking-widest mb-4">{HOUSE_NAMES[entry.house]}</p>
                  <p className="font-headline text-4xl text-[#e5c483]">{entry.avgScore}</p>
                  <p className="text-xs text-outline uppercase tracking-widest">points</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-xs text-on-surface-variant">+{entry.influence}</span>
                    <span className="text-xs text-outline">influence</span>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <div className="h-4 bg-surface-container-high w-24 animate-pulse" />
                  <div className="h-3 bg-surface-container-high w-16 animate-pulse" />
                  <div className="h-8 bg-surface-container-high w-12 mt-2 animate-pulse" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 text-center pb-8">
        <p className="text-xs text-outline uppercase tracking-[0.3em]">
          Gavel & Globe · MUN and Youth Parliament Club
        </p>
      </div>
    </div>
  );
}

// ─── House View Screen ────────────────────────────────────────────────────────
function HouseViewScreen({ leaderboard }: { leaderboard: LeaderboardEntry[] }) {
  return (
    <div className="h-screen flex flex-col bg-surface relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(229,196,131,0.03)_0%,transparent_60%)]" />

      <div className="relative z-10 px-10 pt-8 pb-4 flex-shrink-0">
        <h1 className="font-headline text-4xl text-[#e5c483] uppercase tracking-widest text-center">
          House Standings
        </h1>
        <div className="w-24 h-[1px] bg-[#e5c483]/40 mx-auto mt-3" />
      </div>

      <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-px bg-outline-variant/20 relative z-10">
        {(['A','B','C','D'] as const).map(house => {
          const houseTeams = leaderboard.filter(t => t.house === house);
          const color = HOUSE_COLORS[house];
          return (
            <div key={house} className="bg-surface flex flex-col p-6">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-3 h-3" style={{ backgroundColor: color }} />
                <h2 className="font-headline text-lg uppercase tracking-wider" style={{ color }}>
                  {HOUSE_NAMES[house]}
                </h2>
              </div>
              <div className="space-y-3 flex-1">
                {houseTeams.map((t, i) => (
                  <div key={t.id} className="flex items-center gap-3 py-2 border-b border-outline-variant/20 last:border-0">
                    <span className="text-xs text-outline w-4 text-center">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-label truncate text-on-surface">{t.name}</p>
                      <div className="h-1 bg-surface-container-high mt-1">
                        <div className="h-full score-bar" style={{ width: `${Math.max(5, Math.round(t.avgScore / (houseTeams[0]?.avgScore || 1) * 100))}%`, backgroundColor: color, opacity: 0.7 }} />
                      </div>
                    </div>
                    <span className="text-sm font-headline flex-shrink-0" style={{ color }}>{t.avgScore}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main Display Component ───────────────────────────────────────────────────
export default function DisplayPage() {
  const { leaderboard, gameState, activeEvent, setLeaderboard, setGameState } = useGameStore();
  const mode = gameState?.displayMode ?? 'LEADERBOARD';

  // Bootstrap: pull state from REST on first load, then socket takes over
  useEffect(() => {
    scoresApi.getLeaderboard()
      .then((lb) => { if (lb?.length) setLeaderboard(lb); })
      .catch(() => {});
    // Also fetch game state in case socket hasn't connected yet
    import('@/lib/api').then(({ gameApi }) =>
      gameApi.getState()
        .then((gs) => { if (gs) setGameState(gs); })
        .catch(() => {})
    );
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Render correct screen based on mode
  if (mode === 'CRISIS' && activeEvent) return <CrisisScreen event={activeEvent} />;
  if (mode === 'EVENT' && activeEvent) return <RavenEventScreen event={activeEvent} />;
  if (mode === 'FINAL_ROUND') return <FinalRoundScreen leaderboard={leaderboard} />;
  if (mode === 'HOUSE_VIEW') return <HouseViewScreen leaderboard={leaderboard} />;
  return <LeaderboardScreen leaderboard={leaderboard} gameState={gameState} />;
}
