'use client';
import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { authApi } from '@/lib/api';
import { useGameStore } from '@/lib/store';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { setAuth } = useGameStore();
  const router = useRouter();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await authApi.login(email, password);
      localStorage.setItem('dwcs_token', data.token);
      setAuth(data.token, data.user);
      toast.success(`Welcome, ${data.user.name}`, { icon: '👑' });
      if (data.user.role === 'ADMIN') router.push('/admin');
      else if (data.user.role === 'JUDGE') router.push('/judge');
      else router.push('/display');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center relative overflow-hidden">
      {/* Background grid */}
      <div className="absolute inset-0 opacity-[0.02]" style={{
        backgroundImage: 'linear-gradient(#d8e3f4 1px, transparent 1px), linear-gradient(90deg, #d8e3f4 1px, transparent 1px)',
        backgroundSize: '80px 80px'
      }} />
      {/* Radial glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(229,196,131,0.04)_0%,transparent_70%)]" />

      <div className="relative z-10 w-full max-w-md px-8">
        {/* Logo */}
        <div className="flex flex-col items-center mb-12">
          <div className="w-24 h-24 relative mb-6">
            <Image src="/logo.png" alt="Gavel & Globe" fill className="object-contain drop-shadow-[0_0_20px_rgba(229,196,131,0.3)]" />
          </div>
          <h1 className="font-headline text-3xl text-[#e5c483] tracking-widest uppercase text-center">
            Dynasty Wars
          </h1>
          <p className="text-on-surface-variant text-sm tracking-widest uppercase mt-2">
            Control System · Gavel & Globe Club
          </p>
        </div>

        {/* Form */}
        <div className="bg-surface-container border border-outline-variant/40 p-8 ambient-panel">
          <div className="absolute top-0 left-0 w-full h-[2px] gold-gradient-bg opacity-60" />
          <h2 className="font-headline text-xl text-[#e5c483] mb-8 uppercase tracking-widest text-center">
            Enter the Council
          </h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-label uppercase tracking-widest text-on-surface-variant mb-2">
                Credential
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="w-full bg-surface-container-high border border-outline-variant px-4 py-3 text-on-surface placeholder:text-outline focus:outline-none focus:border-[#e5c483] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-label uppercase tracking-widest text-on-surface-variant mb-2">
                Passphrase
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full bg-surface-container-high border border-outline-variant px-4 py-3 text-on-surface placeholder:text-outline focus:outline-none focus:border-[#e5c483] transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full btn-gold py-4 font-headline font-bold tracking-widest uppercase text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined text-sm animate-spin">refresh</span>
                  Verifying…
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-sm">lock_open</span>
                  Enter the Realm
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-outline-variant/30">
            <p className="text-xs text-outline text-center tracking-widest uppercase">
              Quick Access → Display Panel
            </p>
            <button
              onClick={() => router.push('/display')}
              className="mt-3 w-full bg-surface-container-high border border-outline-variant py-3 text-xs font-label uppercase tracking-widest text-on-surface-variant hover:border-[#e5c483]/40 hover:text-on-surface transition-colors flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-sm">tv</span>
              Open Public Display
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-outline mt-8 tracking-widest uppercase">
          Diplomacy · Leadership · Empowerment
        </p>
      </div>
    </div>
  );
}
