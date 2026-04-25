import Link from 'next/link';
import Image from 'next/image';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 opacity-[0.015]" style={{
        backgroundImage: 'linear-gradient(#d8e3f4 1px, transparent 1px), linear-gradient(90deg, #d8e3f4 1px, transparent 1px)',
        backgroundSize: '60px 60px',
      }} />

      <div className="relative z-10 text-center px-8 max-w-lg">
        <div className="w-20 h-20 relative mx-auto mb-10 opacity-40">
          <Image src="/logo.png" alt="DWCS" fill className="object-contain" />
        </div>

        <p className="font-label text-xs uppercase tracking-[0.3em] text-[#e5c483] mb-4">
          Sector Not Found
        </p>
        <h1 className="font-headline text-8xl text-on-surface mb-4">404</h1>
        <p className="text-on-surface-variant text-sm uppercase tracking-widest mb-10">
          This territory has been erased from the multiverse.
        </p>

        <div className="flex gap-3 justify-center">
          <Link href="/admin"
            className="btn-gold px-6 py-3 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">strategy</span>
            War Room
          </Link>
          <Link href="/display"
            className="bg-surface-container border border-outline-variant px-6 py-3 text-xs font-bold uppercase tracking-widest text-on-surface-variant hover:border-[#e5c483]/40 hover:text-on-surface transition-colors flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">tv</span>
            Display
          </Link>
        </div>
      </div>
    </div>
  );
}
