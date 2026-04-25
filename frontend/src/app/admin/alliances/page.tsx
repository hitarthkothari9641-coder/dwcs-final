'use client';
import { useEffect, useState, useCallback } from 'react';
import { teamsApi } from '@/lib/api';
import { Team, House, HOUSE_COLORS, HOUSE_NAMES } from '@/types';
import { sanitizeDynastySymbol } from '@/lib/dynastySymbols';
import toast from 'react-hot-toast';
import clsx from 'clsx';

// ─── Alliance Matrix ──────────────────────────────────────────────────────────
type AllianceState = 'NEUTRAL' | 'ALLIED' | 'HOSTILE';

const ALLIANCE_CONFIG: Record<AllianceState, { icon: string; color: string; label: string }> = {
  NEUTRAL: { icon: 'remove',    color: '#998f81', label: 'Neutral' },
  ALLIED:  { icon: 'handshake', color: '#3A6B5D', label: 'Allied'  },
  HOSTILE: { icon: 'swords',    color: '#8B1E2D', label: 'Hostile' },
};

function AllianceCell({
  teamA, teamB, state, onChange,
}: {
  teamA: Team; teamB: Team;
  state: AllianceState;
  onChange: (a: string, b: string, s: AllianceState) => void;
}) {
  const cfg = ALLIANCE_CONFIG[state];
  const cycle: Record<AllianceState, AllianceState> = {
    NEUTRAL: 'ALLIED', ALLIED: 'HOSTILE', HOSTILE: 'NEUTRAL',
  };
  return (
    <button
      onClick={() => onChange(teamA.id, teamB.id, cycle[state])}
      title={`${teamA.name} ↔ ${teamB.name}: ${cfg.label}`}
      className="w-full h-full flex items-center justify-center transition-colors hover:bg-surface-container-high"
      style={{ backgroundColor: `${cfg.color}15` }}
    >
      <span className="material-symbols-outlined text-sm" style={{ color: cfg.color }}>
        {cfg.icon}
      </span>
    </button>
  );
}

function AllianceMatrix({ teams }: { teams: Team[] }) {
  const [matrix, setMatrix] = useState<Record<string, AllianceState>>({});

  const getKey = (a: string, b: string) =>
    a < b ? `${a}__${b}` : `${b}__${a}`;

  const getState = (a: string, b: string): AllianceState =>
    matrix[getKey(a, b)] ?? 'NEUTRAL';

  const setAlliance = (a: string, b: string, state: AllianceState) => {
    setMatrix(prev => ({ ...prev, [getKey(a, b)]: state }));
  };

  const active = teams.filter(t => t.status !== 'ELIMINATED');
  const alliedCount = Object.values(matrix).filter(v => v === 'ALLIED').length;
  const hostileCount = Object.values(matrix).filter(v => v === 'HOSTILE').length;

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">grid_4x4</span>
          Alliance Matrix
        </h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1" style={{ color: '#3A6B5D' }}>
            <span className="material-symbols-outlined text-sm">handshake</span>
            {alliedCount} alliances
          </span>
          <span className="flex items-center gap-1" style={{ color: '#8B1E2D' }}>
            <span className="material-symbols-outlined text-sm">swords</span>
            {hostileCount} conflicts
          </span>
        </div>
      </div>

      <p className="text-xs text-outline mb-4">
        Click a cell to cycle: Neutral → Allied → Hostile. This is for tracking only — not synced to scores.
      </p>

      {/* Legend */}
      <div className="flex gap-4 mb-4">
        {Object.entries(ALLIANCE_CONFIG).map(([state, cfg]) => (
          <div key={state} className="flex items-center gap-1.5 text-xs">
            <span className="material-symbols-outlined text-sm" style={{ color: cfg.color }}>{cfg.icon}</span>
            <span className="text-outline uppercase tracking-widest">{cfg.label}</span>
          </div>
        ))}
      </div>

      {/* Matrix grid */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse" style={{ minWidth: `${active.length * 40 + 140}px` }}>
          <thead>
            <tr>
              <th className="w-36 text-left pb-2" />
              {active.map(t => (
                <th key={t.id} className="w-10 pb-2">
                  <div
                    className="text-[9px] uppercase tracking-widest text-on-surface-variant origin-bottom-left"
                    style={{
                      writingMode: 'vertical-rl',
                      transform: 'rotate(180deg)',
                      maxHeight: '80px',
                      overflow: 'hidden',
                    }}
                  >
                    {t.name.length > 14 ? t.name.substring(0, 12) + '…' : t.name}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {active.map(rowTeam => (
              <tr key={rowTeam.id}>
                <td className="py-0.5 pr-3">
                  <div className="flex items-center gap-2">
                    <div className="w-1 h-5" style={{ backgroundColor: HOUSE_COLORS[rowTeam.house] }} />
                    <span className="text-xs text-on-surface-variant truncate max-w-[110px]">{rowTeam.name}</span>
                  </div>
                </td>
                {active.map(colTeam => (
                  <td key={colTeam.id} className="p-0 w-10 h-10 border border-outline-variant/10">
                    {rowTeam.id === colTeam.id ? (
                      <div className="w-full h-full bg-surface-container-high flex items-center justify-center">
                        <span className="text-outline text-xs">—</span>
                      </div>
                    ) : (
                      <AllianceCell
                        teamA={rowTeam}
                        teamB={colTeam}
                        state={getState(rowTeam.id, colTeam.id)}
                        onChange={setAlliance}
                      />
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── House Summary Cards ──────────────────────────────────────────────────────
function HouseSummaryCard({ house, teams }: { house: House; teams: Team[] }) {
  const houseTeams = teams.filter(t => t.house === house);
  const active = houseTeams.filter(t => t.status === 'ACTIVE');
  const color = HOUSE_COLORS[house];

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-5 ambient-panel relative">
      <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: color }} />
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-outline mb-1">{HOUSE_NAMES[house]}</p>
          <h3 className="font-headline text-2xl" style={{ color }}>House {house}</h3>
        </div>
        <div className="text-right">
          <p className="text-3xl font-headline" style={{ color }}>{active.length}</p>
          <p className="text-xs text-outline">active</p>
        </div>
      </div>
      <div className="space-y-2">
        {houseTeams.map(t => (
          <div key={t.id} className={clsx(
            'flex items-center justify-between py-1.5 border-b border-outline-variant/10 last:border-0',
            t.status === 'ELIMINATED' && 'opacity-40'
          )}>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-sm" style={{ color }}>
                {sanitizeDynastySymbol(t.dynastySymbol)}
              </span>
              <span className="text-xs text-on-surface">{t.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={clsx(
                'text-[10px] border px-1.5 py-0.5 uppercase tracking-widest',
                t.status === 'ACTIVE' ? 'border-[#3A6B5D]/40 text-[#3A6B5D]'
                : t.status === 'FINALIST' ? 'border-[#e5c483]/40 text-[#e5c483]'
                : 'border-outline-variant text-outline'
              )}>
                {t.status}
              </span>
              <span className="text-xs text-outline">+{t.influence}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Bulk Status Control ──────────────────────────────────────────────────────
function BulkControls({ teams, onUpdate }: { teams: Team[]; onUpdate: () => void }) {
  const [loading, setLoading] = useState<string | null>(null);

  const promoteToFinalist = async (house: House) => {
    const houseTeams = teams
      .filter(t => t.house === house && t.status === 'ACTIVE')
      .sort((a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0))
      .slice(0, 2);

    setLoading(`finalist-${house}`);
    try {
      await Promise.all(houseTeams.map(t => teamsApi.update(t.id, { status: 'FINALIST' })));
      toast.success(`Top 2 from House ${house} promoted to Finalist`);
      onUpdate();
    } catch {
      toast.error('Failed to promote');
    } finally {
      setLoading(null);
    }
  };

  const eliminateHouseLosers = async (house: House) => {
    const houseTeams = teams
      .filter(t => t.house === house && t.status === 'ACTIVE')
      .sort((a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0))
      .slice(2); // Everyone after top 2

    if (houseTeams.length === 0) { toast('No teams to eliminate'); return; }
    setLoading(`elim-${house}`);
    try {
      await Promise.all(houseTeams.map(t => teamsApi.update(t.id, { status: 'ELIMINATED' })));
      toast.success(`${houseTeams.length} teams eliminated from House ${house}`);
      onUpdate();
    } catch {
      toast.error('Failed');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-5 flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">manage_accounts</span>
        Bulk Advancement
      </h3>
      <p className="text-xs text-outline mb-4">
        Promote top 2 scorers per house to Finalist, or eliminate the rest.
      </p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(['A', 'B', 'C', 'D'] as House[]).map(house => {
          const color = HOUSE_COLORS[house];
          return (
            <div key={house} className="border border-outline-variant/40 p-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color }}>
                House {house}
              </p>
              <button
                onClick={() => promoteToFinalist(house)}
                disabled={!!loading}
                className="w-full py-2 text-[10px] font-bold uppercase tracking-widest border transition-colors disabled:opacity-50"
                style={{ borderColor: `${color}60`, color }}
              >
                {loading === `finalist-${house}` ? '…' : '▲ Top 2 Finalist'}
              </button>
              <button
                onClick={() => eliminateHouseLosers(house)}
                disabled={!!loading}
                className="w-full py-2 text-[10px] font-bold uppercase tracking-widest border border-[#8B1E2D]/40 text-[#8B1E2D] hover:bg-[#8B1E2D]/10 transition-colors disabled:opacity-50"
              >
                {loading === `elim-${house}` ? '…' : '✕ Eliminate Rest'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function AdminAlliancesPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTeams(await teamsApi.getAll());
    } catch {
      toast.error('Failed to load teams');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const activeCount = teams.filter(t => t.status === 'ACTIVE').length;
  const finalistCount = teams.filter(t => t.status === 'FINALIST').length;
  const eliminatedCount = teams.filter(t => t.status === 'ELIMINATED').length;

  return (
    <div className="p-8 pb-16">
      {/* Header */}
      <header className="mb-8">
        <p className="font-label text-xs uppercase tracking-[0.2em] text-[#e5c483] mb-2 flex items-center gap-2">
          <span className="w-6 h-[1px] bg-[#e5c483]" />
          Diplomatic Matrix
        </p>
        <h1 className="font-headline text-5xl text-on-surface tracking-tight">Diplomacy</h1>
        <p className="text-on-surface-variant text-sm mt-1 uppercase tracking-widest">
          Alliance tracking · House advancement controls
        </p>
      </header>

      {/* Status chips */}
      <div className="flex gap-4 mb-8 flex-wrap">
        {[
          { label: 'Active', count: activeCount, color: '#3A6B5D' },
          { label: 'Finalist', count: finalistCount, color: '#e5c483' },
          { label: 'Eliminated', count: eliminatedCount, color: '#8B1E2D' },
        ].map(({ label, count, color }) => (
          <div key={label} className="flex items-center gap-3 bg-surface-container border border-outline-variant/40 px-5 py-3">
            <div className="w-2 h-2" style={{ backgroundColor: color }} />
            <span className="text-xs uppercase tracking-widest text-outline">{label}</span>
            <span className="text-xl font-headline" style={{ color }}>{count}</span>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-surface-container border border-outline-variant/20 h-48 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {/* House summary grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {(['A', 'B', 'C', 'D'] as House[]).map(h => (
              <HouseSummaryCard key={h} house={h} teams={teams} />
            ))}
          </div>

          {/* Bulk controls */}
          <BulkControls teams={teams} onUpdate={load} />

          {/* Alliance matrix */}
          <AllianceMatrix teams={teams} />
        </div>
      )}
    </div>
  );
}
