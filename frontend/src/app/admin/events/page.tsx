'use client';
import { useEffect, useState } from 'react';
import { eventsApi } from '@/lib/api';
import { GameEvent, EVENT_LABELS, EVENT_ICONS } from '@/types';
import clsx from 'clsx';

const TYPE_STYLES = {
  RAVEN:  { color: '#e5c483', bg: 'bg-[#e5c483]/10',  border: 'border-[#e5c483]/40' },
  CRISIS: { color: '#8B1E2D', bg: 'bg-[#8B1E2D]/10',  border: 'border-[#8B1E2D]/40' },
  POWER:  { color: '#3A6B5D', bg: 'bg-[#3A6B5D]/10',  border: 'border-[#3A6B5D]/40' },
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'RAVEN' | 'CRISIS' | 'POWER'>('ALL');

  useEffect(() => {
    eventsApi.getAll()
      .then(setEvents)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = events.filter(e => filter === 'ALL' || e.type === filter);

  return (
    <div className="p-8 pb-16">
      <header className="mb-8">
        <p className="font-label text-xs uppercase tracking-[0.2em] text-[#e5c483] mb-2 flex items-center gap-2">
          <span className="w-6 h-[1px] bg-[#e5c483]" />
          Decree Archive
        </p>
        <h1 className="font-headline text-5xl text-on-surface tracking-tight">Event Log</h1>
      </header>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {(['RAVEN','CRISIS','POWER'] as const).map(t => {
          const count = events.filter(e => e.type === t).length;
          const s = TYPE_STYLES[t];
          return (
            <div key={t} className={clsx('bg-surface-container border p-5', s.border)}>
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-2xl" style={{ color: s.color }}>
                  {EVENT_ICONS[t]}
                </span>
                <div>
                  <p className="text-xs uppercase tracking-widest text-outline">{EVENT_LABELS[t]}</p>
                  <p className="text-2xl font-headline" style={{ color: s.color }}>{count}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter */}
      <div className="flex gap-3 mb-6">
        {(['ALL','RAVEN','CRISIS','POWER'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={clsx('px-4 py-2 text-xs font-bold uppercase tracking-widest border transition-colors',
              filter === f ? 'border-[#e5c483] text-[#e5c483]' : 'border-outline-variant text-outline hover:text-on-surface')}>
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({length:5}).map((_,i) => (
            <div key={i} className="bg-surface-container border border-outline-variant/20 h-20 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(ev => {
            const s = TYPE_STYLES[ev.type];
            return (
              <div key={ev.id} className={clsx('bg-surface-container border p-5 relative', s.border)}>
                <div className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: s.color }} />
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <span className="material-symbols-outlined text-lg mt-0.5" style={{ color: s.color }}>
                      {EVENT_ICONS[ev.type]}
                    </span>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-xs font-bold uppercase tracking-widest" style={{ color: s.color }}>
                          {EVENT_LABELS[ev.type]}
                        </span>
                        <span className="text-xs text-outline">Round {ev.round}</span>
                        {!ev.active && <span className="text-[10px] border border-outline-variant px-1.5 py-0.5 text-outline uppercase tracking-widest">Dismissed</span>}
                      </div>
                      <p className="text-sm text-on-surface-variant">{ev.message}</p>
                      {ev.targets.length > 0 && (
                        <p className="text-xs text-outline mt-2">
                          Targets: {ev.targets.map(t => t.team.name).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-outline whitespace-nowrap">
                    {new Date(ev.createdAt).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="text-center text-outline py-12 uppercase tracking-widest text-sm">
              No decrees issued yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
