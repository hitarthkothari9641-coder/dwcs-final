'use client';
import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[DWCS Error]', error);
  }, [error]);

  return (
    <html lang="en" className="dark">
      <body className="bg-[#09141f] text-[#d8e3f4] min-h-screen flex flex-col items-center justify-center px-8">
        <div className="text-center max-w-lg">
          <div className="w-16 h-16 bg-[#8B1E2D]/20 border-2 border-[#8B1E2D] flex items-center justify-center mx-auto mb-8">
            <span className="material-symbols-outlined text-[#8B1E2D] text-3xl">warning</span>
          </div>

          <p className="font-label text-xs uppercase tracking-[0.3em] text-[#8B1E2D] mb-4">
            System Fault
          </p>
          <h1 className="font-headline text-4xl text-[#d8e3f4] mb-4">
            A Crisis Has Occurred
          </h1>
          <p className="text-[#998f81] text-sm mb-2">
            {error.message || 'An unexpected error destabilised the realm.'}
          </p>
          {error.digest && (
            <p className="text-[10px] text-[#4d463a] uppercase tracking-widest mb-8">
              Ref: {error.digest}
            </p>
          )}

          <button
            onClick={reset}
            className="bg-gradient-to-tr from-[#e5c483] to-[#c8a96a] text-[#402d00] px-8 py-3 font-bold uppercase tracking-widest text-xs"
          >
            Restore Order
          </button>
        </div>
      </body>
    </html>
  );
}
