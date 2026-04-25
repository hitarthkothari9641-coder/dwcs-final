'use client';
import Image from 'next/image';

export function LoadingScreen({ message = 'Summoning the Council…' }: { message?: string }) {
  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-8">
      <div className="relative w-20 h-20 animate-pulse">
        <Image src="/logo.png" alt="DWCS" fill className="object-contain opacity-60" />
      </div>
      <div className="space-y-3 text-center">
        <div className="flex items-center justify-center gap-2">
          <div className="w-1.5 h-1.5 bg-[#e5c483] rounded-full animate-bounce [animation-delay:-0.3s]" />
          <div className="w-1.5 h-1.5 bg-[#e5c483] rounded-full animate-bounce [animation-delay:-0.15s]" />
          <div className="w-1.5 h-1.5 bg-[#e5c483] rounded-full animate-bounce" />
        </div>
        <p className="text-xs uppercase tracking-widest text-outline font-label">{message}</p>
      </div>
    </div>
  );
}
