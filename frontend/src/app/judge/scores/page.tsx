'use client';
import { useEffect, useState } from 'react';
import { scoresApi } from '@/lib/api';
import { useGameStore } from '@/lib/store';
import { ScoreEntry, HOUSE_COLORS, HOUSE_NAMES } from '@/types';
import { sanitizeDynastySymbol } from '@/lib/dynastySymbols';
import clsx from 'clsx';

interface EnrichedScore extends ScoreEntry {
  total: number;
}

function ScoreRow({ score }: { score: EnrichedScore }) {
  const [expanded, setExpanded] = useState(false);
  const houseColor = score.team ? HOUSE_COLORS[score.team.house] : '#998f81';
  const maxTotal = 100;
  const pct = Math.round((score.total / maxTotal) * 100);

  const breakdown = [
    { label: 'Strategy', value: score.strategy, max: 25 },
    { label: 'Argument', value: score.argument, max: 20 },
    { label: 'Adaptability', value: score.adaptability, max: 20 },
    { label: 'Presence', value: score.presence, max: 15 },
    { label: 'Agenda', value: score.agendaScore, max: 20 },
  ];

  return (
    <div className={clsx(
      'bg-surface-container border transition-all duration-200',
      score.submitted ? 'border-outline-variant/40' : 'border-outline-variant/20 opacity-60'
    )}>
      <div
        className="px-6 py-4 flex items-center gap-4 cursor-pointer hover:bg-surface-container-high transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        {/* House strip */}
        <div className="w-1 h-10 flex-shrink-0" style={{ backgroundColor: houseColor }} />

        {/* Dynasty */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span className="material-symbols-outlined text-lg flex-shrink-0" style={{ color: houseColor }}>
            {sanitizeDynastySymbol(score.team?.dynastySymbol)}
          </span>
          <div className="min-w-0">
            <p className="font-headline text-sm text-on-surface truncate">
              {score.team?.name ?? score.teamId}
            </p>
            <p className="text-[10px] text-outline uppercase tracking-widest">
              {score.team ? HOUSE_NAMES[score.team.house] : ''} · Round {score.round}
            </p>
          </div>
        </div>

        {/* Score bar */}
        <div className="flex-1 hidden md:block mx-4">
          <div className="h-1 bg-surface-container-highest">
            <div
              className="h-full score-bar transition-all"
              style={{ width: `${pct}%`, backgroundColor: houseColor }}
            />
          </div>
        </div>

        {/* Total */}
        <div className="flex items-center gap-4 flex-shrink-0">
          <div className="text-right">
            <p className="text-2xl font-headline text-[#e5c483]">{score.total}</p>
            <p className="text-[10px] text-outline">/ {maxTotal}</p>
          </div>
          <div className="flex flex-col items-center gap-1">
            {score.submitted ? (
              <span className="text-[10px] border border-[#3A6B5D] text-[#3A6B5D] px-1.5 py-0.5 uppercase tracking-widest">
                Sealed
              </span>
            ) : (
              <span className="text-[10px] border border-outline-variant text-outline px-1.5 py-0.5 uppercase tracking-widest">
                Draft
              </span>
            )}
          </div>
          <span className="material-symbols-outlined text-outline text-sm">
            {expanded ? 'expand_less' : 'expand_more'}
          </span>
        </div>
      </div>

      {/* Expanded breakdown */}
      {expanded && (
        <div className="px-6 pb-5 border-t border-outline-variant/20 pt-4 animate-fade-in">
          <div className="grid grid-cols-5 gap-3">
            {breakdown.map(({ label, value, max }) => {
              const p = Math.round((value / max) * 100);
              return (
                <div key={label} className="bg-surface-container-high border border-outline-variant/30 p-3 text-center">
                  <p className="text-[10px] text-outline uppercase tracking-widest mb-2">{label}</p>
                  <p className="text-xl font-headline text-[#e5c483]">{value}</p>
                  <p className="text-[10px] text-outline mb-2">/ {max}</p>
                  <div className="h-0.5 bg-surface-container-highest">
                    <div
                      className="h-full"
                      style={{ width: `${p}%`, backgroundColor: houseColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-outline mt-3 text-right">
            Submitted: {score.submitted
              ? new Date(score.updatedAt).toLocaleString()
              : 'Not yet submitted'}
          </p>
        </div>
      )}
    </div>
  );
}

export default function JudgeScoresPage() {
  const { user, gameState } = useGameStore();
  const [scores, setScores] = useState<EnrichedScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [roundFilter, setRoundFilter] = useState<number | 'ALL'>('ALL');

  useEffect(() => {
    scoresApi.getMine()
      .then((data: ScoreEntry[]) => {
        const enriched: EnrichedScore[] = data.map(s => ({
          ...s,
          total: s.strategy + s.argument + s.adaptability + s.presence + s.agendaScore,
        }));
        setScores(enriched.sort((a, b) => b.round - a.round || b.total - a.total));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const currentRound = gameState?.currentRound ?? 1;
  const rounds = [...new Set(scores.map(s => s.round))].sort((a, b) => b - a);
  const filtered = scores.filter(s => roundFilter === 'ALL' || s.round === roundFilter);
  const submitted = filtered.filter(s => s.submitted).length;
  const avgScore = filtered.length > 0
    ? Math.round(filtered.reduce((sum, s) => sum + s.total, 0) / filtered.length)
    : 0;

  return (
    <div className="p-8 pb-16">
      {/* Header */}
      <header className="mb-8">
        <p className="font-label text-xs uppercase tracking-[0.2em] text-[#e5c483] mb-2 flex items-center gap-2">
          <span className="w-6 h-[1px] bg-[#e5c483]" />
          Score Archive
        </p>
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-headline text-5xl text-on-surface tracking-tight">
              Sealed Verdicts
            </h1>
            <p className="text-on-surface-variant text-sm mt-1 uppercase tracking-widest">
              {user?.name} · All Rounds
            </p>
          </div>
          {/* Summary stats */}
          <div className="flex gap-4">
            <div className="bg-surface-container border border-outline-variant/40 px-5 py-3 text-center ambient-panel">
              <p className="text-xs text-outline uppercase tracking-widest">Sealed</p>
              <p className="text-2xl font-headline text-[#e5c483]">
                {submitted}
                <span className="text-base text-outline"> / {filtered.length}</span>
              </p>
            </div>
            <div className="bg-surface-container border border-outline-variant/40 px-5 py-3 text-center ambient-panel">
              <p className="text-xs text-outline uppercase tracking-widest">Avg Score</p>
              <p className="text-2xl font-headline text-[#e5c483]">{avgScore}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Round filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <button
          onClick={() => setRoundFilter('ALL')}
          className={clsx(
            'px-4 py-2 text-xs font-bold uppercase tracking-widest border transition-colors',
            roundFilter === 'ALL'
              ? 'border-[#e5c483] text-[#e5c483]'
              : 'border-outline-variant text-outline hover:text-on-surface'
          )}
        >
          All Rounds
        </button>
        {rounds.map(r => (
          <button
            key={r}
            onClick={() => setRoundFilter(r)}
            className={clsx(
              'px-4 py-2 text-xs font-bold uppercase tracking-widest border transition-colors',
              roundFilter === r
                ? 'border-[#e5c483] text-[#e5c483]'
                : 'border-outline-variant text-outline hover:text-on-surface'
            )}
          >
            Round {r}
            {r === currentRound && (
              <span className="ml-2 text-[#3A6B5D]">●</span>
            )}
          </button>
        ))}
      </div>

      {/* Scores list */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="bg-surface-container border border-outline-variant/20 h-16 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-4xl text-outline block mb-4">
            history_edu
          </span>
          <p className="text-outline uppercase tracking-widest text-sm">
            No verdicts sealed yet.
          </p>
          <p className="text-outline/60 text-xs mt-2">
            Submit scores from the Council panel to see them here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(s => (
            <ScoreRow key={s.id} score={s} />
          ))}
        </div>
      )}

      {/* Legend */}
      <div className="mt-8 pt-6 border-t border-outline-variant/20 flex flex-wrap gap-6 text-xs text-outline uppercase tracking-widest">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 border border-[#3A6B5D]" />
          Sealed = submitted to leaderboard
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 border border-outline-variant" />
          Draft = autosaved, not yet submitted
        </div>
      </div>
    </div>
  );
}
