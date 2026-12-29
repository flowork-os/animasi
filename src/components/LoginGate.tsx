import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Play, Sparkles, User } from 'lucide-react';
import {
  clearAccessUnlocked,
  isAccessUnlocked,
  persistAccessUnlocked,
  validateAccessCredentials,
} from '../sim/accessGate.ts';

interface ParticleSpec {
  left: string;
  top: string;
  size: number;
  color: string;
  duration: string;
  delay: string;
  rounded: string;
}

const PARTICLES: ReadonlyArray<ParticleSpec> = [
  { left: '8%', top: '82%', size: 6, color: '#00e5ff', duration: '6.8s', delay: '0s', rounded: 'rounded-full' },
  { left: '16%', top: '90%', size: 8, color: '#ff2bd6', duration: '8.2s', delay: '1.1s', rounded: 'rounded-sm rotate-12' },
  { left: '24%', top: '76%', size: 5, color: '#fbbf24', duration: '6.1s', delay: '0.5s', rounded: 'rounded-full' },
  { left: '33%', top: '88%', size: 7, color: '#38bdf8', duration: '7.4s', delay: '2.0s', rounded: 'rounded-sm rotate-45' },
  { left: '42%', top: '80%', size: 5, color: '#22ff88', duration: '6.9s', delay: '0.8s', rounded: 'rounded-full' },
  { left: '54%', top: '86%', size: 8, color: '#f59e0b', duration: '8.6s', delay: '1.5s', rounded: 'rounded-sm rotate-12' },
  { left: '63%', top: '78%', size: 6, color: '#ff2bd6', duration: '7.1s', delay: '0.3s', rounded: 'rounded-full' },
  { left: '72%', top: '92%', size: 7, color: '#00e5ff', duration: '7.8s', delay: '2.4s', rounded: 'rounded-sm rotate-45' },
  { left: '81%', top: '84%', size: 5, color: '#a855f7', duration: '6.5s', delay: '1.8s', rounded: 'rounded-full' },
  { left: '90%', top: '89%', size: 8, color: '#fbbf24', duration: '8.0s', delay: '0.6s', rounded: 'rounded-sm rotate-12' },
  { left: '12%', top: '58%', size: 4, color: '#ffffff', duration: '5.5s', delay: '1.3s', rounded: 'rounded-full' },
  { left: '87%', top: '60%', size: 4, color: '#ffffff', duration: '5.8s', delay: '2.2s', rounded: 'rounded-full' },
  { left: '28%', top: '66%', size: 4, color: '#00e5ff', duration: '6.3s', delay: '2.9s', rounded: 'rounded-full' },
  { left: '75%', top: '64%', size: 4, color: '#ff2bd6', duration: '6.7s', delay: '1.6s', rounded: 'rounded-full' },
];

interface LoginGateProps {
  children: (onLogout: () => void) => React.ReactNode;
}

export function LoginGate({ children }: LoginGateProps) {
  const [unlocked, setUnlocked] = useState<boolean>(() => isAccessUnlocked());
  const [unlocking, setUnlocking] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  const handleLogout = () => {
    clearAccessUnlocked();
    setUnlocked(false);
    setUnlocking(false);
    setUsername('');
    setPassword('');
    setError(null);
  };

  if (unlocked) {
    return <>{children(handleLogout)}</>;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (unlocking) return;

    const result = validateAccessCredentials(username, password);
    if (!result.ok) {
      setError(result.error ?? 'Username atau password salah.');
      setShaking(false);
      window.requestAnimationFrame(() => {
        setShaking(true);
        window.setTimeout(() => setShaking(false), 450);
      });
      return;
    }

    setError(null);
    setUnlocking(true);
    persistAccessUnlocked(remember);

    window.setTimeout(() => {
      setUnlocked(true);
    }, 460);
  };

  return (
    <main
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#060a14] text-slate-100 select-none ${
        unlocking ? 'flow-unlock-exit pointer-events-none' : ''
      }`}
      aria-label="Halaman Login FLOW-ANIMATION"
    >
      {/* Ambient drifting neon glow orbs */}
      <div
        className="flow-orb-a pointer-events-none absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full opacity-35 blur-[96px]"
        style={{ background: 'radial-gradient(circle, #00e5ff 0%, rgba(0,229,255,0) 70%)' }}
      />
      <div
        className="flow-orb-b pointer-events-none absolute -bottom-28 -right-20 w-[460px] h-[460px] rounded-full opacity-35 blur-[104px]"
        style={{ background: 'radial-gradient(circle, #ff2bd6 0%, rgba(255,43,214,0) 70%)' }}
      />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[300px] rounded-full opacity-20 blur-[110px]"
        style={{ background: 'radial-gradient(circle, #f59e0b 0%, rgba(245,158,11,0) 70%)' }}
      />

      {/* Animated perspective neon stage grid */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] overflow-hidden">
        <div
          className="absolute inset-0 z-10"
          style={{
            background:
              'linear-gradient(to bottom, #060a14 0%, rgba(6,10,20,0.45) 38%, rgba(6,10,20,0) 100%)',
          }}
        />
        <div className="flow-neon-grid absolute -left-1/2 -right-1/2 top-0 h-[220%] opacity-65" />
      </div>

      {/* Floating playful sparks & toy blocks */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className={`flow-particle absolute ${p.rounded}`}
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              boxShadow: `0 0 12px ${p.color}`,
              animationDuration: p.duration,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>

      {/* Center login card with animated rotating neon border */}
      <div
        className={`relative z-20 w-[calc(100vw-32px)] max-w-[410px] p-[2px] rounded-2xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.65)] ${
          shaking ? 'flow-shake' : 'flow-enter'
        }`}
      >
        {/* Rotating conic neon glow border */}
        <div
          className="flow-border-spin pointer-events-none absolute -inset-[65%]"
          style={{
            background:
              'conic-gradient(from 0deg, #00e5ff, transparent 22%, #ff2bd6 48%, transparent 70%, #f59e0b 90%, #00e5ff)',
          }}
        />

        <div className="relative rounded-[14px] bg-[#0b1220]/94 backdrop-blur-xl px-7 py-8 sm:px-8 sm:py-9">
          {/* Header / Floating Logo */}
          <div className="flex flex-col items-center text-center mb-6">
            <div className="flow-logo-float relative mb-4">
              <div className="absolute inset-0 rounded-2xl bg-amber-400/35 blur-xl" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-500 text-slate-950 flex items-center justify-center font-black text-2xl tracking-tight shadow-[0_10px_30px_rgba(245,158,11,0.45)] border border-amber-200/70">
                FA
              </div>
              <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-cyan-400 text-slate-950 flex items-center justify-center shadow-[0_0_14px_#00e5ff]">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              FLOW-ANIMATION
            </h1>
            <p className="mt-1 text-xs font-medium tracking-wide text-cyan-300/90 uppercase">
              Studio 3D Pribadi &amp; Keluarga
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="login-username"
                className="block text-xs font-semibold text-slate-300"
              >
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyan-400/80" />
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Masukkan username"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-600/60 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/25 focus:outline-none transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fuchsia-400/80" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Masukkan password"
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-slate-900/90 border border-slate-600/60 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:ring-2 focus:ring-fuchsia-400/25 focus:outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="accent-cyan-400 rounded cursor-pointer"
              />
              <span>Ingat saya di perangkat ini</span>
            </label>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-3 py-2 text-xs font-medium text-rose-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={unlocking}
              className="relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-500 px-4 py-3 text-sm font-extrabold tracking-wide text-slate-950 shadow-[0_8px_28px_rgba(0,229,255,0.32)] hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-80"
            >
              <span
                className="flow-btn-shine pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-white/40 blur-sm"
                aria-hidden="true"
              />
              <span className="relative flex items-center justify-center gap-2">
                <Play className="w-4 h-4 fill-current" />
                <span>{unlocking ? 'Membuka Studio...' : 'Masuk ke Studio'}</span>
              </span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
