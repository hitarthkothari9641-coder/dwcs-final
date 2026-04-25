'use client';
import { useEffect, useRef } from 'react';
import { useGameStore } from '@/lib/store';
import { getSocket } from '@/lib/socket';
import toast from 'react-hot-toast';

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { setLeaderboard, setGameState, setActiveEvent, setSpeakingTeam, setConnected } = useGameStore();
  const boundRef = useRef(false);

  useEffect(() => {
    if (boundRef.current) return;
    boundRef.current = true;

    const token = localStorage.getItem('dwcs_token') ?? undefined;
    const socket = getSocket(token);

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', (reason) => {
      setConnected(false);
      if (reason !== 'io client disconnect') {
        toast.error('Connection lost — reconnecting…', { id: 'ws-reconnect', duration: 3000 });
      }
    });
    socket.on('connect_error', () => setConnected(false));
    socket.io.on('reconnect', () => { toast.dismiss('ws-reconnect'); setConnected(true); });

    socket.on('sync:state', ({ gameState, leaderboard }) => {
      setGameState(gameState);
      setLeaderboard(leaderboard);
    });
    socket.on('leaderboard:updated', setLeaderboard);
    socket.on('event:triggered', ({ event, displayMode }) => {
      setActiveEvent(event);
      setGameState((prev: any) => prev ? { ...prev, displayMode, eventActive: true } : null);
    });
    socket.on('event:dismissed', ({ gameState }) => { setActiveEvent(null); setGameState(gameState); });
    socket.on('gamestate:updated', setGameState);
    socket.on('round:changed', (state) => {
      setGameState(state);
      toast.success(`Round ${state.currentRound} begins`, { icon: '⚔️', id: `round-${state.currentRound}` });
    });
    socket.on('display:mode_changed', ({ mode }) => {
      setGameState((prev: any) => prev ? { ...prev, displayMode: mode } : null);
    });
    socket.on('team:speaking', ({ teamId }) => setSpeakingTeam(teamId));
    socket.on('announcement', ({ message }) => toast(message, { icon: '📜', duration: 6000 }));

    return () => {
      ['connect','disconnect','connect_error','sync:state','leaderboard:updated',
       'event:triggered','event:dismissed','gamestate:updated','round:changed',
       'display:mode_changed','team:speaking','announcement'].forEach(e => socket.off(e));
      boundRef.current = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <>{children}</>;
}
