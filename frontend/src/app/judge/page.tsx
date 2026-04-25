'use client';
import { useEffect, useState, useRef, useCallback } from 'react';
import { teamsApi, scoresApi } from '@/lib/api';
import { useGameStore } from '@/lib/store';
import { Team, House, AgendaStatus, HOUSE_COLORS, HOUSE_NAMES } from '@/types';
import { sanitizeDynastySymbol } from '@/lib/dynastySymbols';
import toast from 'react-hot-toast';
import clsx from 'clsx';

// ─── Score Slider ─────────────────────────────────────────────────────────────
interface SliderProps {
  label: string; max: number; value: number;
  onChange: (v: number) => void; disabled?: boolean;
}
function ScoreSlider({ label, max, value, onChange, disabled }: SliderProps) {
  const pct = Math.round((value / max) * 100);
  return (
    <div className={clsx('space-y-2', disabled && 'opacity-50')}>
      <div className="flex justify-between items-center">
        <label className="text-xs font-label uppercase tracking-widest text-on-surface-variant">{label}</label>
        <div className="flex items-center gap-2">
          <span className="text-lg font-headline text-[#e5c483]">{value}</span>
          <span className="text-xs text-outline">/ {max}</span>
        </div>
      </div>
      <div className="relative">
        <div className="h-1 bg-secondary-container w-full">
          <div className="h-full bg-[#e5c483] transition-all duration-150 score-bar" style={{ width: `${pct}%` }} />
        </div>
        <input type="range" min={0} max={max} value={value}
          onChange={e => onChange(Number(e.target.value))}
          disabled={disabled}
          className="absolute inset-0 opacity-0 w-full cursor-pointer disabled:cursor-not-allowed"
          style={{ height: '24px', top: '-10px' }}
        />
        {/* Tick marks */}
        <div className="flex justify-between mt-1">
          {[0, Math.round(max/2), max].map(v => (
            <span key={v} className="text-[9px] text-outline">{v}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Team Score Card ──────────────────────────────────────────────────────────
interface TeamScoreCardProps {
  team: Team;
  round: number;
  judgeId: string;
  isSpeaking: boolean;
  existingScore?: any;
  onSubmit: () => void;
}

function TeamScoreCard({ team, round, judgeId, isSpeaking, existingScore, onSubmit }: TeamScoreCardProps) {
  const [scores, setScores] = useState({
    strategy: existingScore?.strategy ?? 0,
    argument: existingScore?.argument ?? 0,
    adaptability: existingScore?.adaptability ?? 0,
    presence: existingScore?.presence ?? 0,
    agendaScore: existingScore?.agendaScore ?? 0,
  });
  const [agendaStatus, setAgendaStatus] = useState<AgendaStatus>(team.agendaStatus);
  const [submitted, setSubmitted] = useState(existingScore?.submitted ?? false);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(isSpeaking);
  const autoSaveTimer = useRef<NodeJS.Timeout>();

  const total = scores.strategy + scores.argument + scores.adaptability + scores.presence + scores.agendaScore;
  const maxTotal = 25 + 20 + 20 + 15 + 20;
  const houseColor = HOUSE_COLORS[team.house];

  // Autosave on change
  const triggerAutosave = useCallback((newScores: typeof scores) => {
    if (submitted) return;
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      try {
        await scoresApi.save({ teamId: team.id, round, ...newScores, submitted: false });
      } catch {}
    }, 1500);
  }, [submitted, team.id, round]);

  const handleChange = (key: keyof typeof scores, val: number) => {
    const next = { ...scores, [key]: val };
    setScores(next);
    triggerAutosave(next);
  };

  const handleAgendaChange = (status: AgendaStatus) => {
    setAgendaStatus(status);
    const agendaScore = status === 'COMPLETE' ? 20 : status === 'PARTIAL' ? 10 : 0;
    handleChange('agendaScore', agendaScore);
  };

  const handleSubmit = async () => {
    if (submitted) { toast.error('Already submitted for this team'); return; }
    setSaving(true);
    try {
      await scoresApi.save({ teamId: team.id, round, ...scores, submitted: true });
      setSubmitted(true);
      toast.success(`${team.name} — verdict sealed`, { icon: '🔴' });
      onSubmit();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Submission failed');
    } finally { setSaving(false); }
  };

  return (
    <div className={clsx(
      'bg-surface-container border relative transition-all duration-300 ambient-panel',
      isSpeaking ? 'border-[#e5c483] shadow-gold-glow' : 'border-outline-variant/40',
      submitted && 'opacity-70'
    )}>
      {/* House color strip */}
      <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ backgroundColor: houseColor }} />

      {/* Header */}
      <div className="p-5 flex items-center justify-between cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-surface-container-high border border-outline-variant flex items-center justify-center flex-shrink-0 relative">
            <span className="material-symbols-outlined text-[#e5c483]">{sanitizeDynastySymbol(team.dynastySymbol)}</span>
            {isSpeaking && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#e5c483] rounded-full animate-pulse" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-headline text-base text-on-surface">{team.name}</h3>
              {isSpeaking && (
                <span className="text-[10px] border border-[#e5c483] text-[#e5c483] px-1.5 py-0.5 uppercase tracking-widest animate-pulse">
                  Speaking
                </span>
              )}
              {submitted && (
                <span className="text-[10px] border border-[#3A6B5D] text-[#3A6B5D] px-1.5 py-0.5 uppercase tracking-widest">
                  Sealed
                </span>
              )}
            </div>
            <p className="text-xs text-outline">{HOUSE_NAMES[team.house]} · Round {round}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-2xl font-headline text-[#e5c483]">{total}</p>
            <p className="text-xs text-outline">/ {maxTotal}</p>
          </div>
          <span className="material-symbols-outlined text-outline text-sm">
            {expanded ? 'expand_less' : 'expand_more'}
          </span>
        </div>
      </div>

      {/* Score content */}
      {expanded && (
        <div className="px-5 pb-5 border-t border-outline-variant/30 pt-5 space-y-6">
          {/* Parchment card */}
          <div className="bg-parchment p-5 space-y-5">
            <ScoreSlider label="Strategy & Intelligence" max={25}
              value={scores.strategy} onChange={v => handleChange('strategy', v)} disabled={submitted} />
            <ScoreSlider label="Argument & Clarity" max={20}
              value={scores.argument} onChange={v => handleChange('argument', v)} disabled={submitted} />
            <ScoreSlider label="Adaptability" max={20}
              value={scores.adaptability} onChange={v => handleChange('adaptability', v)} disabled={submitted} />
            <ScoreSlider label="Presence & Dominance" max={15}
              value={scores.presence} onChange={v => handleChange('presence', v)} disabled={submitted} />
          </div>

          {/* Agenda evaluation */}
          <div>
            <p className="text-xs font-label uppercase tracking-widest text-on-surface-variant mb-3">
              Hidden Agenda Evaluation
            </p>
            <div className="grid grid-cols-4 gap-2">
              {([
                { val: 'HIDDEN', label: 'Unknown', pts: 0 },
                { val: 'FAILED', label: 'Failed', pts: 0 },
                { val: 'PARTIAL', label: 'Partial', pts: 10 },
                { val: 'COMPLETE', label: 'Complete', pts: 20 },
              ] as const).map(({ val, label, pts }) => (
                <button key={val} onClick={() => !submitted && handleAgendaChange(val)}
                  disabled={submitted}
                  className={clsx(
                    'py-3 border text-center transition-all text-xs',
                    agendaStatus === val
                      ? val === 'COMPLETE' ? 'border-[#3A6B5D] text-[#3A6B5D] bg-[#3A6B5D]/10'
                      : val === 'PARTIAL' ? 'border-[#e5c483] text-[#e5c483] bg-[#e5c483]/10'
                      : val === 'FAILED' ? 'border-[#8B1E2D] text-[#8B1E2D] bg-[#8B1E2D]/10'
                      : 'border-outline-variant text-outline'
                      : 'border-outline-variant/40 text-outline hover:text-on-surface disabled:cursor-not-allowed'
                  )}>
                  <span className="block font-bold uppercase tracking-widest">{label}</span>
                  <span className="text-[10px]">{pts > 0 ? `+${pts} pts` : '0 pts'}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Total + submit */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 bg-surface-container-high border border-outline-variant p-3">
              <p className="text-xs text-outline uppercase tracking-widest mb-1">Total Score</p>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-headline text-[#e5c483]">{total}</span>
                <span className="text-sm text-outline mb-1">/ {maxTotal}</span>
              </div>
              <div className="h-1 bg-secondary-container mt-2">
                <div className="h-full bg-[#e5c483] score-bar" style={{ width: `${Math.round(total/maxTotal*100)}%` }} />
              </div>
            </div>

            <button onClick={handleSubmit} disabled={submitted || saving}
              className={clsx(
                'btn-wax-seal w-16 h-16 flex-shrink-0 flex flex-col items-center justify-center gap-0.5 transition-all',
                (submitted || saving) && 'opacity-50 cursor-not-allowed'
              )}>
              {saving
                ? <span className="material-symbols-outlined text-white text-lg animate-spin">refresh</span>
                : submitted
                ? <span className="material-symbols-outlined text-white text-lg">done_all</span>
                : <>
                    <span className="material-symbols-outlined text-white text-lg">seal</span>
                    <span className="text-[9px] text-white/80 uppercase tracking-widest">Seal</span>
                  </>
              }
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Judge Page ──────────────────────────────────────────────────────────
export default function JudgePage() {
  const { user, gameState, speakingTeamId } = useGameStore();
  const [teams, setTeams] = useState<Team[]>([]);
  const [myScores, setMyScores] = useState<any[]>([]);
  const [houseFilter, setHouseFilter] = useState<House | 'ALL'>('ALL');
  const [loading, setLoading] = useState(true);
  const round = gameState?.currentRound ?? 1;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [t, s] = await Promise.all([teamsApi.getAll(), scoresApi.getMine()]);
      setTeams(t);
      setMyScores(s);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = teams
    .filter(t => t.status !== 'ELIMINATED')
    .filter(t => houseFilter === 'ALL' || t.house === houseFilter)
    .sort((a, b) => {
      if (a.id === speakingTeamId) return -1;
      if (b.id === speakingTeamId) return 1;
      return a.name.localeCompare(b.name);
    });

  const submittedCount = myScores.filter(s => s.submitted && s.round === round).length;

  const getExisting = (teamId: string) =>
    myScores.find(s => s.teamId === teamId && s.round === round);

  return (
    <div className="p-8 pb-16">
      <header className="mb-8">
        <p className="font-label text-xs uppercase tracking-[0.2em] text-[#e5c483] mb-2 flex items-center gap-2">
          <span className="w-6 h-[1px] bg-[#e5c483]" />
          Council of Elders
        </p>
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-headline text-5xl text-on-surface tracking-tight">Score Council</h1>
            <p className="text-on-surface-variant text-sm mt-1 uppercase tracking-widest">
              {user?.name} · Round {round}
            </p>
          </div>
          <div className="flex items-center gap-4 text-right">
            <div className="bg-surface-container border border-outline-variant p-4">
              <p className="text-xs text-outline uppercase tracking-widest">Sealed</p>
              <p className="text-2xl font-headline text-[#e5c483]">{submittedCount} <span className="text-base text-outline">/ {filtered.length}</span></p>
            </div>
          </div>
        </div>
      </header>

      {/* House filters */}
      <div className="flex gap-3 mb-6 flex-wrap">
        <button onClick={() => setHouseFilter('ALL')}
          className={clsx('px-4 py-2 text-xs font-bold uppercase tracking-widest border transition-colors',
            houseFilter === 'ALL' ? 'border-[#e5c483] text-[#e5c483]' : 'border-outline-variant text-outline hover:text-on-surface')}>
          All Houses
        </button>
        {(['A','B','C','D'] as House[]).map(h => (
          <button key={h} onClick={() => setHouseFilter(h)}
            className={clsx('px-4 py-2 text-xs font-bold uppercase tracking-widest border transition-colors',
              houseFilter === h ? 'border-[#e5c483] text-[#e5c483]' : 'border-outline-variant text-outline hover:text-on-surface')}>
            {HOUSE_NAMES[h]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({length:4}).map((_,i) => (
            <div key={i} className="bg-surface-container border border-outline-variant/20 h-24 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(t => (
            <TeamScoreCard
              key={t.id}
              team={t}
              round={round}
              judgeId={user?.id ?? ''}
              isSpeaking={t.id === speakingTeamId}
              existingScore={getExisting(t.id)}
              onSubmit={load}
            />
          ))}
          {filtered.length === 0 && (
            <p className="text-center text-outline py-16 uppercase tracking-widest">
              No dynasties to score.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
