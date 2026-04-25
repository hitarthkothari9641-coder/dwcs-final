'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/lib/store';
import { authApi } from '@/lib/api';
import { TopNavBar } from '@/components/shared/TopNavBar';
import { SideNavBar } from '@/components/shared/SideNavBar';
import { SocketProvider } from '@/components/shared/SocketProvider';
import { LoadingScreen } from '@/components/shared/LoadingScreen';

export default function JudgeLayout({ children }: { children: React.ReactNode }) {
  const { user, token, setAuth } = useGameStore();
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('dwcs_token');
    if (!storedToken && !token) { router.replace('/login'); return; }

    if (storedToken && !user) {
      authApi.me()
        .then((data) => {
          setAuth(storedToken, data.user);
          if (data.user.role === 'DISPLAY') router.replace('/display');
          if (data.user.role === 'ADMIN')   router.replace('/admin');
        })
        .catch(() => router.replace('/login'))
        .finally(() => setChecking(false));
    } else {
      setChecking(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (checking || !user) return <LoadingScreen message="Entering the Council…" />;

  const effectiveRole = user.role === 'ADMIN' ? 'JUDGE' : user.role;
  if (effectiveRole === 'DISPLAY') return null;

  return (
    <SocketProvider>
      <div className="min-h-screen bg-surface">
        <TopNavBar role="JUDGE" />
        <SideNavBar role="JUDGE" />
        <main className="ml-64 pt-20 min-h-screen">{children}</main>
      </div>
    </SocketProvider>
  );
}
