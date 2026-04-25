'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore } from '@/lib/store';
import { authApi } from '@/lib/api';
import { TopNavBar } from '@/components/shared/TopNavBar';
import { SideNavBar } from '@/components/shared/SideNavBar';
import { SocketProvider } from '@/components/shared/SocketProvider';
import { LoadingScreen } from '@/components/shared/LoadingScreen';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, token, setAuth } = useGameStore();
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('dwcs_token');
    if (!storedToken && !token) {
      router.replace('/login');
      return;
    }
    // If store was cleared (e.g. page refresh), re-hydrate user from token
    if (storedToken && !user) {
      authApi.me()
        .then((data) => {
          setAuth(storedToken, data.user);
          if (data.user.role !== 'ADMIN') {
            router.replace(data.user.role === 'JUDGE' ? '/judge' : '/display');
          }
        })
        .catch(() => router.replace('/login'))
        .finally(() => setChecking(false));
    } else {
      if (user && user.role !== 'ADMIN') {
        router.replace(user.role === 'JUDGE' ? '/judge' : '/display');
        return;
      }
      setChecking(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (checking || !user || user.role !== 'ADMIN') {
    return <LoadingScreen message="Verifying credentials…" />;
  }

  return (
    <SocketProvider>
      <div className="min-h-screen bg-surface">
        <TopNavBar role="ADMIN" />
        <SideNavBar role="ADMIN" />
        <main className="ml-64 pt-20 min-h-screen">{children}</main>
      </div>
    </SocketProvider>
  );
}
