'use client';
import { SocketProvider } from '@/components/shared/SocketProvider';

// Display panel — public, no auth required.
// Mount SocketProvider without a token (read-only role on backend).
export default function DisplayLayout({ children }: { children: React.ReactNode }) {
  return (
    <SocketProvider>
      <div className="min-h-screen bg-[#09141f] overflow-hidden">
        {children}
      </div>
    </SocketProvider>
  );
}
