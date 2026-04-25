'use client';
import { useEffect, useState, useCallback } from 'react';
import { useGameStore } from '@/lib/store';
import { teamsApi, gameApi, eventsApi, scoresApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { Team, GameEvent, LeaderboardEntry, HOUSE_NAMES, HOUSE_COLORS, EVENT_LABELS, PHASE_LABELS } from '@/types';
import { ConnectionMonitor } from '@/components/admin/ConnectionMonitor';
import toast from 'react-hot-toast';
import clsx from 'clsx';

// â”€â”€â”€ Sub-components â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function StatCard({ icon, label, value, sub }: { icon: string; label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-surface-container border border-outline-variant/40 p-5 ambient-panel relative overflow-hidden">
      <div className="absolute top-0 left-0 w-1 h-full bg-[#e5c483]/40" />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-label uppercase tracking-widest text-on-surface-variant mb-1">{label}</p>
          <p className="text-3xl font-headline text-[#e5c483]">{value}</p>
          {sub && <p className="text-xs text-outline mt-1">{sub}</p>}
        </div>
        <span className="material-symbols-outlined text-[#e5c483]/40 text-4xl">{icon}</span>
      </div>
    </div>
  );
}

function RoundControl({ gameState, onAction }: { gameState: any; onAction: () => void }) {
  const [loading, setLoading] = useState(false);
  const handlePrevious = async () => {
    setLoading(true);
    try {
      await gameApi.previousRound();
      toast.success('Moved to previous round');
      onAction();
    } catch { toast.error('Failed to move to previous round'); }
    finally { setLoading(false); }
  };

  const handleNext = async () => {
    setLoading(true);
    try {
      await gameApi.nextRound();
      toast.success('Round advanced!', { icon: 'âš”ï¸' });
      onAction();
    } catch { toast.error('Failed to advance round'); }
    finally { setLoading(false); }
  };

  const handlePhase = async (phase: string) => {
    try {
      await gameApi.updateState({ gamePhase: phase });
      toast.success(`Phase set: ${phase}`);
      onAction();
    } catch { toast.error('Failed'); }
  };

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">timer</span>
        Round Control
      </h3>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 bg-surface-container-high border border-outline-variant p-3 text-center">
          <p className="text-xs text-outline uppercase tracking-widest">Current Phase</p>
          <p className="text-[#e5c483] font-headline text-sm mt-1">
            {gameState ? PHASE_LABELS[gameState.gamePhase as keyof typeof PHASE_LABELS] : 'â€”'}
          </p>
        </div>
        <div className="w-12 h-12 bg-surface-container-high border border-outline-variant flex items-center justify-center">
          <span className="text-2xl font-headline text-[#e5c483]">{gameState?.currentRound ?? 1}</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button onClick={handlePrevious} disabled={loading}
          className="bg-surface-container-high border border-outline-variant py-2.5 text-xs font-bold uppercase tracking-widest text-[#e5c483] hover:border-[#e5c483]/40 transition-colors flex items-center justify-center gap-1 disabled:opacity-50">
          <span className="material-symbols-outlined text-sm">skip_previous</span>
          Prev Round
        </button>
        <button onClick={handleNext} disabled={loading}
          className="btn-gold py-2.5 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-1 disabled:opacity-50">
          <span className="material-symbols-outlined text-sm">skip_next</span>
          Next Round
        </button>
        <button onClick={() => handlePhase('FINAL')}
          className="bg-surface-container-high border border-outline-variant py-2.5 text-xs font-bold uppercase tracking-widest text-[#e5c483] hover:border-[#e5c483]/40 transition-colors flex items-center justify-center gap-1">
          <span className="material-symbols-outlined text-sm">whatshot</span>
          Final Round
        </button>
      </div>
    </div>
  );
}

function DisplayModeControl({ current, onSet }: { current: string; onSet: (mode: string) => void }) {
  const modes = [
    { id: 'LEADERBOARD', icon: 'leaderboard', label: 'Leaderboard' },
    { id: 'HOUSE_VIEW',  icon: 'grid_view',   label: 'Houses' },
    { id: 'FINAL_ROUND', icon: 'whatshot',    label: 'Final Mode' },
  ];

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">tv</span>
        Display Mode
      </h3>
      <div className="grid grid-cols-3 gap-2">
        {modes.map(m => (
          <button key={m.id} onClick={() => onSet(m.id)}
            className={clsx(
              'py-3 flex flex-col items-center gap-1 border text-xs uppercase tracking-widest transition-all font-label',
              current === m.id
                ? 'border-[#e5c483] text-[#e5c483] bg-[#e5c483]/10'
                : 'border-outline-variant text-outline hover:border-[#e5c483]/40 hover:text-on-surface'
            )}>
            <span className="material-symbols-outlined text-lg">{m.icon}</span>
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ChaosEngine({ teams, round, onEventFired }: { teams: Team[]; round: number; onEventFired: () => void }) {
  const [type, setType] = useState<'RAVEN' | 'CRISIS' | 'POWER'>('RAVEN');
  const [message, setMessage] = useState('');
  const [targetIds, setTargetIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const PRESETS = {
    RAVEN: [
      'Your ally has signed a secret pact against you. Lose -2 influence.',
      'Spy detected. Reveal ONE partial agenda of any team.',
      'Public uprising: weakest team gains +3 influence.',
      'Royal scandal: strongest team loses -3 influence.',
      'Secret weapon unlocked: gain one extra rebuttal.',
    ],
    CRISIS: [
      'Time Distortion â†’ Reverse your stance for 2 minutes',
      'Information Blackout â†’ No notes allowed',
      'Economic Collapse â†’ Alliances give no benefit this round',
      'Dragon Rampage â†’ Random team gets Â±5 influence (dice roll)',
      'Reality Glitch â†’ Moderator changes motion mid-debate',
    ],
    POWER: [
      'Time Freeze activated â†’ Stop opponent for 20 seconds',
      'Double Impact â†’ Next argument scores 2x',
      'Shield deployed â†’ Block one attack or raven message',
      'Expose â†’ Reveal partial agenda of chosen opponent',
      'Override â†’ Interrupt and take the floor',
    ],
  };

  const toggleTarget = (id: string) =>
    setTargetIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const fire = async () => {
    if (!message.trim()) { toast.error('Write a message first'); return; }
    setLoading(true);
    try {
      await eventsApi.trigger({ type, message, targetIds, round });
      toast.success(`${EVENT_LABELS[type]} dispatched!`, { icon: type === 'RAVEN' ? 'ðŸª¶' : type === 'CRISIS' ? 'âš ï¸' : 'âš¡' });
      setMessage('');
      setTargetIds([]);
      onEventFired();
    } catch { toast.error('Failed to trigger event'); }
    finally { setLoading(false); }
  };

  const dismiss = async () => {
    try {
      await eventsApi.dismiss();
      toast.success('Event dismissed');
    } catch { toast.error('Failed'); }
  };

  const typeConfig = {
    RAVEN: { icon: 'mail', color: '#e5c483', bg: 'border-[#e5c483]/40' },
    CRISIS: { icon: 'warning', color: '#8B1E2D', bg: 'border-[#8B1E2D]/60' },
    POWER:  { icon: 'bolt',    color: '#3A6B5D', bg: 'border-[#3A6B5D]/60' },
  };

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">bolt</span>
          Chaos Engine
        </h3>
        <button onClick={dismiss}
          className="text-xs uppercase tracking-widest text-outline border border-outline-variant px-3 py-1 hover:border-[#e5c483]/40 hover:text-[#e5c483] transition-colors">
          Dismiss Active
        </button>
      </div>

      {/* Type selector */}
      <div className="grid grid-cols-3 gap-2 mb-5">
        {(['RAVEN', 'CRISIS', 'POWER'] as const).map(t => (
          <button key={t} onClick={() => setType(t)}
            className={clsx(
              'py-2.5 border text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-1.5 transition-all',
              type === t ? `border-[${typeConfig[t].color}] bg-surface-container-high text-[${typeConfig[t].color}]` : 'border-outline-variant text-outline hover:text-on-surface'
            )}
            style={type === t ? { borderColor: typeConfig[t].color, color: typeConfig[t].color } : {}}>
            <span className="material-symbols-outlined text-sm">{typeConfig[t].icon}</span>
            {EVENT_LABELS[t]}
          </button>
        ))}
      </div>

      {/* Presets */}
      <div className="mb-4">
        <p className="text-xs uppercase tracking-widest text-outline mb-2">Quick Presets</p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS[type].map((p, i) => (
            <button key={i} onClick={() => setMessage(p)}
              className="text-xs bg-surface-container-high border border-outline-variant px-2 py-1 text-on-surface-variant hover:text-on-surface hover:border-[#e5c483]/30 transition-colors truncate max-w-[200px]">
              {p.substring(0, 40)}â€¦
            </button>
          ))}
        </div>
      </div>

      {/* Message */}
      <textarea value={message} onChange={e => setMessage(e.target.value)}
        placeholder="Write the royal decreeâ€¦"
        rows={3}
        className="w-full bg-surface-container-high border border-outline-variant px-4 py-3 text-on-surface placeholder:text-outline resize-none focus:outline-none focus:border-[#e5c483] transition-colors text-sm mb-4" />

      {/* Target teams */}
      <div className="mb-5">
        <p className="text-xs uppercase tracking-widest text-outline mb-2">Target Teams (optional)</p>
        <div className="flex flex-wrap gap-1.5">
          {teams.map(t => (
            <button key={t.id} onClick={() => toggleTarget(t.id)}
              className={clsx(
                'text-xs px-2.5 py-1 border transition-colors',
                targetIds.includes(t.id)
                  ? 'border-[#e5c483] text-[#e5c483] bg-[#e5c483]/10'
                  : 'border-outline-variant text-outline hover:text-on-surface'
              )}>
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <button onClick={fire} disabled={loading}
        className="w-full btn-gold py-3.5 font-headline font-bold uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50">
        {loading ? <span className="material-symbols-outlined animate-spin text-sm">refresh</span> : <span className="material-symbols-outlined text-sm">send</span>}
        Send Decree
      </button>
    </div>
  );
}

function ScoreOverride({ teams, onDone }: { teams: Team[]; onDone: () => void }) {
  const [selected, setSelected] = useState('');
  const [delta, setDelta] = useState(0);
  const [loading, setLoading] = useState(false);

  const apply = async () => {
    if (!selected || delta === 0) { toast.error('Select a team and enter a value'); return; }
    setLoading(true);
    try {
      await teamsApi.adjustInfluence(selected, delta);
      toast.success(`${delta > 0 ? '+' : ''}${delta} influence applied`);
      setDelta(0);
      onDone();
    } catch { toast.error('Failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">tune</span>
        Influence Override
      </h3>
      <select value={selected} onChange={e => setSelected(e.target.value)}
        className="w-full bg-surface-container-high border border-outline-variant px-3 py-2.5 text-on-surface focus:outline-none focus:border-[#e5c483] mb-3 text-sm">
        <option value="">Select dynastyâ€¦</option>
        {teams.map(t => <option key={t.id} value={t.id}>{t.name} (House {t.house})</option>)}
      </select>
      <div className="flex gap-2 mb-3">
        {[-10, -5, -3, +3, +5, +10].map(v => (
          <button key={v} onClick={() => setDelta(v)}
            className={clsx('flex-1 py-2 text-xs font-bold border transition-colors',
              delta === v
                ? v > 0 ? 'border-[#3A6B5D] text-[#3A6B5D] bg-[#3A6B5D]/10' : 'border-[#8B1E2D] text-[#8B1E2D] bg-[#8B1E2D]/10'
                : 'border-outline-variant text-outline hover:text-on-surface'
            )}>
            {v > 0 ? `+${v}` : v}
          </button>
        ))}
      </div>
      <button onClick={apply} disabled={loading}
        className="w-full btn-gold py-2.5 text-xs font-bold uppercase tracking-widest disabled:opacity-50">
        Apply Override
      </button>
    </div>
  );
}

function SpeakingControl({ teams, onSet }: { teams: Team[]; onSet: (id: string | null) => void }) {
  const [speaking, setSpeaking] = useState<string | null>(null);

  const set = (id: string | null) => {
    setSpeaking(id);
    onSet(id);
    getSocket(localStorage.getItem('dwcs_token') || undefined)
      ?.emit('admin:set_speaking', { teamId: id });
  };

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">mic</span>
        Now Speaking
      </h3>
      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        <button onClick={() => set(null)}
          className={clsx('w-full text-left px-3 py-2 text-xs border transition-colors',
            !speaking ? 'border-[#e5c483] text-[#e5c483]' : 'border-outline-variant text-outline hover:text-on-surface')}>
          â€” None
        </button>
        {teams.filter(t => t.status === 'ACTIVE').map(t => (
          <button key={t.id} onClick={() => set(t.id)}
            className={clsx('w-full text-left px-3 py-2 text-xs border transition-colors flex items-center justify-between',
              speaking === t.id ? 'border-[#e5c483] text-[#e5c483] bg-[#e5c483]/10' : 'border-outline-variant text-outline hover:text-on-surface')}>
            <span>{t.name}</span>
            <span className="text-[10px] uppercase">House {t.house}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function LiveLeaderboardMini({ leaderboard }: { leaderboard: LeaderboardEntry[] }) {
  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">leaderboard</span>
        Live Standings
      </h3>
      <div className="space-y-2">
        {leaderboard.slice(0, 8).map((t, i) => (
          <div key={t.id} className="flex items-center gap-3 py-2 border-b border-outline-variant/20 last:border-0">
            <span className={clsx('text-xs font-bold w-5 text-center', i === 0 ? 'text-[#e5c483]' : 'text-outline')}>
              {i + 1}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-label truncate text-on-surface">{t.name}</p>
              <p className="text-[10px] text-outline">House {t.house}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-[#e5c483]">{t.avgScore}</p>
              <p className="text-[10px] text-outline">+{t.influence} inf</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// â”€â”€â”€ Main Page â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export default function AdminWarRoom() {
  const { leaderboard, gameState } = useGameStore();
  const [teams, setTeams] = useState<Team[]>([]);
  const [events, setEvents] = useState<GameEvent[]>([]);

  const refresh = useCallback(async () => {
    const [t, e] = await Promise.all([teamsApi.getAll(), eventsApi.getAll()]);
    setTeams(t);
    setEvents(e);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const activeTeams = teams.filter(t => t.status === 'ACTIVE').length;
  const totalInfluence = teams.reduce((s, t) => s + t.influence, 0);

  const setDisplay = async (mode: string) => {
    try {
      await gameApi.setDisplay(mode);
      toast.success(`Display â†’ ${mode}`);
    } catch { toast.error('Failed'); }
  };

  return (
    <div className="p-8 pb-16">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-label text-xs uppercase tracking-[0.2em] text-[#e5c483] mb-2 flex items-center gap-2">
              <span className="w-6 h-[1px] bg-[#e5c483]" />
              Command Center
            </p>
            <h1 className="font-headline text-5xl text-on-surface tracking-tight">War Room</h1>
            <p className="text-on-surface-variant text-sm mt-2 uppercase tracking-widest">
              Game of Thrones · Live Operations
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => getSocket(localStorage.getItem('dwcs_token') || undefined)
                ?.emit('admin:announce', { message: 'Attention all factions â€” stand by for a royal decree.' })}
              className="bg-surface-container-high border border-outline-variant px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-on-surface-variant hover:border-[#e5c483]/40 hover:text-[#e5c483] transition-colors flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">campaign</span>
              Announce
            </button>
            <a href="/display" target="_blank"
              className="btn-gold px-4 py-2.5 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">open_in_new</span>
              Open Display
            </a>
          </div>
        </div>
      </header>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon="groups" label="Active Dynasties" value={activeTeams} sub={`${teams.length} total`} />
        <StatCard icon="military_tech" label="Current Round" value={gameState?.currentRound ?? 1} sub={gameState ? PHASE_LABELS[gameState.gamePhase] : 'â€”'} />
        <StatCard icon="bolt" label="Events Fired" value={events.length} sub="this session" />
        <StatCard icon="stars" label="Total Influence" value={totalInfluence} sub="across all dynasties" />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left col */}
        <div className="lg:col-span-2 space-y-6">
          <ChaosEngine teams={teams} round={gameState?.currentRound ?? 1} onEventFired={refresh} />
          <div className="grid grid-cols-2 gap-6">
            <RoundControl gameState={gameState} onAction={refresh} />
            <DisplayModeControl current={gameState?.displayMode ?? 'LEADERBOARD'} onSet={setDisplay} />
          </div>
          <ScoreOverride teams={teams} onDone={refresh} />
        </div>

        {/* Right col */}
        <div className="space-y-6">
          <ConnectionMonitor />
          <SpeakingControl teams={teams} onSet={() => {}} />
          <LiveLeaderboardMini leaderboard={leaderboard} />
          {/* Recent events feed */}
          <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
            <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">history</span>
              Recent Decrees
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {events.slice(0, 10).map(ev => (
                <div key={ev.id} className="flex items-start gap-2 py-2 border-b border-outline-variant/20 last:border-0">
                  <span className={clsx('material-symbols-outlined text-sm mt-0.5 flex-shrink-0',
                    ev.type === 'RAVEN' ? 'text-[#e5c483]' : ev.type === 'CRISIS' ? 'text-[#8B1E2D]' : 'text-[#3A6B5D]')}>
                    {ev.type === 'RAVEN' ? 'mail' : ev.type === 'CRISIS' ? 'warning' : 'bolt'}
                  </span>
                  <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-2">{ev.message}</p>
                </div>
              ))}
              {events.length === 0 && <p className="text-xs text-outline">No decrees yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

