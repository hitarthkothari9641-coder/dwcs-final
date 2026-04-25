'use client';
import { useEffect, useState } from 'react';
import { getSocket } from '@/lib/socket';
import clsx from 'clsx';

interface ConnectedClient {
  userId: string;
  role: string;
  name: string;
}

export function ConnectionMonitor() {
  const [clients, setClients] = useState<ConnectedClient[]>([]);

  useEffect(() => {
    const token = localStorage.getItem('dwcs_token') ?? undefined;
    const socket = getSocket(token);

    const onConnected = (client: ConnectedClient) =>
      setClients((prev) => {
        if (prev.find((c) => c.userId === client.userId)) return prev;
        return [...prev, client];
      });

    const onDisconnected = (client: ConnectedClient) =>
      setClients((prev) => prev.filter((c) => c.userId !== client.userId));

    socket.on('client:connected', onConnected);
    socket.on('client:disconnected', onDisconnected);

    return () => {
      socket.off('client:connected', onConnected);
      socket.off('client:disconnected', onDisconnected);
    };
  }, []);

  const judges  = clients.filter((c) => c.role === 'JUDGE');
  const display = clients.filter((c) => c.role === 'DISPLAY');

  const roleColor: Record<string, string> = {
    JUDGE:   '#e5c483',
    DISPLAY: '#3A6B5D',
    ADMIN:   '#8B1E2D',
  };

  return (
    <div className="bg-surface-container border border-outline-variant/40 p-6 ambient-panel">
      <h3 className="font-headline text-sm uppercase tracking-widest text-[#e5c483] mb-4 flex items-center gap-2">
        <span className="material-symbols-outlined text-sm">wifi</span>
        Live Connections
      </h3>

      {/* Summary badges */}
      <div className="flex gap-3 mb-4">
        <div className="flex items-center gap-2 bg-surface-container-high border border-[#e5c483]/30 px-3 py-2">
          <span className="w-2 h-2 bg-[#e5c483] rounded-full animate-pulse" />
          <span className="text-xs uppercase tracking-widest text-[#e5c483]">
            {judges.length} Judge{judges.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-high border border-[#3A6B5D]/30 px-3 py-2">
          <span className="w-2 h-2 bg-[#3A6B5D] rounded-full animate-pulse" />
          <span className="text-xs uppercase tracking-widest text-[#3A6B5D]">
            {display.length} Display{display.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Client list */}
      <div className="space-y-1.5 max-h-40 overflow-y-auto">
        {clients.length === 0 ? (
          <p className="text-xs text-outline italic">No connections yet.</p>
        ) : (
          clients.map((c) => (
            <div key={c.userId}
              className="flex items-center justify-between py-1.5 border-b border-outline-variant/10 last:border-0">
              <div className="flex items-center gap-2">
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: roleColor[c.role] ?? '#998f81' }}
                />
                <span className="text-xs text-on-surface">{c.name}</span>
              </div>
              <span
                className="text-[10px] uppercase tracking-widest"
                style={{ color: roleColor[c.role] ?? '#998f81' }}
              >
                {c.role}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
