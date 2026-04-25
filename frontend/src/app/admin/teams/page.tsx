'use client';
import { useEffect, useState } from 'react';
import { teamsApi } from '@/lib/api';
import { Team, House, AgendaStatus, HOUSE_COLORS, HOUSE_NAMES } from '@/types';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { DYNASTY_SYMBOLS, sanitizeDynastySymbol } from '@/lib/dynastySymbols';

function parseIdentity(name: string) {
  const trimmed = name.trim();
  const match = trimmed.match(/^(.+)\s+\((.+)\)$/);
  if (!match) return { personName: '', teamName: trimmed };

  return {
    personName: match[1].trim(),
    teamName: match[2].trim(),
  };
}

function formatIdentity(personName: string, teamName: string) {
  const person = personName.trim();
  const team = teamName.trim();

  if (!person && !team) return '';
  if (!person) return team;
  if (!team) return person;
  return `${person} (${team})`;
}

function TeamCard({ team, onUpdate }: { team: Team; onUpdate: () => void }) {
  const [editing, setEditing] = useState(false);
  const [status, setStatus] = useState(team.status);
  const [agendaStatus, setAgendaStatus] = useState<AgendaStatus>(team.agendaStatus);
  const [house, setHouse] = useState<House>(team.house);
  const [personName, setPersonName] = useState(parseIdentity(team.name).personName);
  const [teamName, setTeamName] = useState(parseIdentity(team.name).teamName);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setStatus(team.status);
    setAgendaStatus(team.agendaStatus);
    setHouse(team.house);
    const parsed = parseIdentity(team.name);
    setPersonName(parsed.personName);
    setTeamName(parsed.teamName);
  }, [team]);

  const save = async () => {
    const name = formatIdentity(personName, teamName);
    if (!name) {
      toast.error('Please add at least a person or team name');
      return;
    }

    setLoading(true);
    try {
      await teamsApi.update(team.id, { name, house, status, agendaStatus });
      toast.success(`${name} updated`);
      setEditing(false);
      onUpdate();
    } catch {
      toast.error('Update failed');
    } finally {
      setLoading(false);
    }
  };

  const remove = async () => {
    const label = formatIdentity(personName, teamName) || team.name;
    if (!confirm(`Remove "${label}" from the roster?`)) return;

    setDeleting(true);
    try {
      await teamsApi.delete(team.id);
      toast.success(`${label} removed`);
      onUpdate();
    } catch {
      toast.error('Failed to remove entry');
    } finally {
      setDeleting(false);
    }
  };

  const houseColor = HOUSE_COLORS[team.house];
  const parsed = parseIdentity(team.name);
  const agendaColors: Record<AgendaStatus, string> = {
    HIDDEN: 'text-outline border-outline-variant',
    PARTIAL: 'text-[#e5c483] border-[#e5c483]/40',
    COMPLETE: 'text-[#3A6B5D] border-[#3A6B5D]/60',
    FAILED: 'text-[#8B1E2D] border-[#8B1E2D]/60',
  };

  return (
    <div
      className={clsx(
        'bg-surface-container border p-5 ambient-panel relative transition-all',
        team.status === 'ELIMINATED'
          ? 'border-outline-variant/20 opacity-60'
          : 'border-outline-variant/40 hover:border-[#e5c483]/30'
      )}
    >
      <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: houseColor }} />

      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-surface-container-high border border-outline-variant flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-[#e5c483] text-lg">
              {sanitizeDynastySymbol(team.dynastySymbol)}
            </span>
          </div>
          <div>
            <h3 className="font-headline text-sm text-on-surface">{parsed.personName || parsed.teamName}</h3>
            <p className="text-xs text-outline uppercase tracking-widest">
              {parsed.personName ? `Team ${parsed.teamName}` : parsed.teamName}
            </p>
            <p className="text-[10px] text-outline uppercase tracking-widest mt-0.5">{HOUSE_NAMES[team.house]}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={clsx('text-[10px] border px-2 py-0.5 uppercase tracking-widest', agendaColors[team.agendaStatus])}>
            {team.agendaStatus}
          </span>
          <button
            onClick={() => setEditing(!editing)}
            className="text-outline hover:text-[#e5c483] transition-colors"
            aria-label={editing ? 'Close editor' : 'Edit roster entry'}
          >
            <span className="material-symbols-outlined text-sm">{editing ? 'close' : 'edit'}</span>
          </button>
          <button
            onClick={remove}
            disabled={deleting}
            className="text-outline hover:text-[#8B1E2D] transition-colors disabled:opacity-50"
            aria-label="Delete roster entry"
          >
            <span className="material-symbols-outlined text-sm">delete</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 text-xs mb-3">
        <div className="flex items-center gap-1 text-on-surface-variant">
          <span className="material-symbols-outlined text-sm">stars</span>
          <span>{team.avgScore ?? 0} avg pts</span>
        </div>
        <div className="flex items-center gap-1 text-on-surface-variant">
          <span className="material-symbols-outlined text-sm">military_tech</span>
          <span>{team.influence} influence</span>
        </div>
      </div>

      {editing && (
        <div className="border-t border-outline-variant/30 pt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] uppercase tracking-widest text-outline block mb-1">Person Name</label>
              <input
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="Arya Stark"
                className="w-full bg-surface-container-highest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-[#e5c483]"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest text-outline block mb-1">Team Name</label>
              <input
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Winter Wolves"
                className="w-full bg-surface-container-highest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-[#e5c483]"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-widest text-outline block mb-1">House</label>
            <select
              value={house}
              onChange={(e) => setHouse(e.target.value as House)}
              className="w-full bg-surface-container-highest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-[#e5c483]"
            >
              {(['A', 'B', 'C', 'D'] as House[]).map((h) => (
                <option key={h} value={h}>
                  {HOUSE_NAMES[h]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-widest text-outline block mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as Team['status'])}
              className="w-full bg-surface-container-highest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-[#e5c483]"
            >
              <option value="ACTIVE">Active</option>
              <option value="ELIMINATED">Eliminated</option>
              <option value="FINALIST">Finalist</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] uppercase tracking-widest text-outline block mb-1">Agenda Status</label>
            <select
              value={agendaStatus}
              onChange={(e) => setAgendaStatus(e.target.value as AgendaStatus)}
              className="w-full bg-surface-container-highest border border-outline-variant px-3 py-2 text-xs text-on-surface focus:outline-none focus:border-[#e5c483]"
            >
              <option value="HIDDEN">Hidden</option>
              <option value="PARTIAL">Partial</option>
              <option value="COMPLETE">Complete</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button onClick={save} disabled={loading} className="w-full btn-gold py-2 text-xs font-bold uppercase tracking-widest disabled:opacity-50">
              Save
            </button>
            <button
              onClick={remove}
              disabled={deleting}
              className="w-full border border-[#8B1E2D]/60 text-[#ffb4ab] py-2 text-xs font-bold uppercase tracking-widest hover:bg-[#8B1E2D]/10 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [filter, setFilter] = useState<House | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ELIMINATED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [newPersonName, setNewPersonName] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [newHouse, setNewHouse] = useState<House>('A');
  const [newSymbol, setNewSymbol] = useState<string>(DYNASTY_SYMBOLS[0]);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setTeams(await teamsApi.getAll());
    } catch {
      toast.error('Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createEntry = async () => {
    const name = formatIdentity(newPersonName, newTeamName);
    if (!name) {
      toast.error('Please enter person name or team name');
      return;
    }

    setCreating(true);
    try {
      await teamsApi.create({
        name,
        house: newHouse,
        dynastySymbol: newSymbol,
      });
      toast.success(`${name} added`);
      setNewPersonName('');
      setNewTeamName('');
      setNewSymbol(DYNASTY_SYMBOLS[Math.floor(Math.random() * DYNASTY_SYMBOLS.length)]);
      await load();
    } catch {
      toast.error('Failed to add entry');
    } finally {
      setCreating(false);
    }
  };

  const filtered = teams.filter(
    (t) => (filter === 'ALL' || t.house === filter) && (statusFilter === 'ALL' || t.status === statusFilter)
  );

  const byHouse = (['A', 'B', 'C', 'D'] as House[]).map((h) => ({
    house: h,
    count: teams.filter((t) => t.house === h && t.status === 'ACTIVE').length,
  }));

  return (
    <div className="p-8 pb-16">
      <header className="mb-8">
        <p className="font-label text-xs uppercase tracking-[0.2em] text-[#e5c483] mb-2 flex items-center gap-2">
          <span className="w-6 h-[1px] bg-[#e5c483]" />
          Team Management
        </p>
        <h1 className="font-headline text-5xl text-on-surface tracking-tight">People and Houses</h1>
      </header>

      <section className="bg-surface-container border border-outline-variant/40 p-5 ambient-panel mb-8">
        <h2 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-4">Add Team Member</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            value={newPersonName}
            onChange={(e) => setNewPersonName(e.target.value)}
            placeholder="Person Name"
            className="bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-[#e5c483]"
          />
          <input
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            placeholder="Team Name"
            className="bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-[#e5c483]"
          />
          <select
            value={newHouse}
            onChange={(e) => setNewHouse(e.target.value as House)}
            className="bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-[#e5c483]"
          >
            {(['A', 'B', 'C', 'D'] as House[]).map((h) => (
              <option key={h} value={h}>
                {HOUSE_NAMES[h]}
              </option>
            ))}
          </select>
          <select
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value)}
            className="bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-[#e5c483]"
          >
            {DYNASTY_SYMBOLS.map((symbol) => (
              <option key={symbol} value={symbol}>
                {symbol}
              </option>
            ))}
          </select>
          <button onClick={createEntry} disabled={creating} className="btn-gold px-4 py-2 text-xs font-bold uppercase tracking-widest disabled:opacity-50">
            Add Entry
          </button>
        </div>
        <p className="text-xs text-outline mt-3">
          Stored format: <span className="text-on-surface-variant">Person Name (Team Name)</span>
        </p>
      </section>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {byHouse.map(({ house, count }) => (
          <button
            key={house}
            onClick={() => setFilter(filter === house ? 'ALL' : house)}
            className={clsx(
              'p-4 border text-left transition-all',
              filter === house
                ? 'border-[#e5c483] bg-[#e5c483]/5'
                : 'border-outline-variant hover:border-[#e5c483]/30 bg-surface-container'
            )}
            style={filter === house ? { borderLeftColor: HOUSE_COLORS[house], borderLeftWidth: 3 } : {}}
          >
            <p className="text-xs uppercase tracking-widest text-outline">{HOUSE_NAMES[house]}</p>
            <p className="text-2xl font-headline mt-1" style={{ color: HOUSE_COLORS[house] }}>
              {count}
            </p>
            <p className="text-xs text-outline">active</p>
          </button>
        ))}
      </div>

      <div className="flex gap-3 mb-6">
        {(['ALL', 'ACTIVE', 'ELIMINATED'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={clsx(
              'px-4 py-2 text-xs font-bold uppercase tracking-widest border transition-colors',
              statusFilter === s ? 'border-[#e5c483] text-[#e5c483]' : 'border-outline-variant text-outline hover:text-on-surface'
            )}
          >
            {s}
          </button>
        ))}
        <span className="ml-auto text-xs text-outline self-center">{filtered.length} entries</span>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-surface-container border border-outline-variant/20 p-5 h-40 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((team) => (
            <TeamCard key={team.id} team={team} onUpdate={load} />
          ))}
        </div>
      )}
    </div>
  );
}
