'use client';
import { useState, useEffect } from 'react';

interface LiveClockProps {
  className?: string;
}

export function LiveClock({ className = '' }: LiveClockProps) {
  const [time, setTime] = useState('');

  useEffect(() => {
    const tick = () =>
      setTime(new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }));

    tick(); // immediate
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Render nothing on server to avoid hydration mismatch
  if (!time) return null;

  return <span className={className}>{time}</span>;
}
