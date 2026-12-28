import { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Alert } from '../components/ui';

function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 40 40" className={className} role="img" aria-label="Logo Auto Content Agent">
      <rect width="40" height="40" rx="12" fill="#58C4F5" />
      <path
        d="M27.5 14.2a9 9 0 1 0 1.9 8.1h-8.2v-3.6h12.1v1.8A12.6 12.6 0 1 1 28.8 10l-3 2.8a8.98 8.98 0 0 0 1.7 1.4Z"
        fill="#08303F"
      />
    </svg>
  );
}

const TELEMETRY_AGENTS = [
  { agent: 'research_agent', tool: 'tavily.search', status: 'verified' },
  { agent: 'planner_agent', tool: 'groq.gpt-oss-120b', status: 'scheduled' },
  { agent: 'designer_agent', tool: 'chromium.dom_qc', status: 'passed' },
  { agent: 'publisher_agent', tool: 'human_gate.approve', status: 'ready' },
];

export default function Login({
  onLogin,
  online = true,
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [telemetryIdx, setTelemetryIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTelemetryIdx((i) => (i + 1) % TELEMETRY_AGENTS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const activeTelemetry = TELEMETRY_AGENTS[telemetryIdx];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin(username, password);
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa username dan password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full overflow-hidden bg-canvas text-ink">
      {/* Subtle fading dot-matrix texture on bottom-left */}
      <div
        className="pointer-events-none absolute inset-0 bg-dot-matrix opacity-80"
        style={{ maskImage: 'radial-gradient(circle at 12% 88%, black 0%, transparent 58%)' }}
        aria-hidden="true"
      />

      <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 lg:grid-cols-12">
        {/* Left Column: Editorial Form (Light Dashboard Palette) */}
        <div className="flex flex-col justify-between px-6 py-8 sm:px-12 sm:py-10 lg:col-span-6 lg:px-16 lg:py-12">
          {/* Brand Anchor */}
          <div className="flex items-center gap-3">
            <LogoMark className="h-9 w-9 shrink-0 shadow-xs" />
            <div>
              <p className="text-sm font-bold tracking-tight text-ink">Auto Content Agent</p>
              <p className="text-[11px] text-ink-muted">Asisten Pemasaran AI</p>
            </div>
          </div>

          {/* Center Form Stack */}
          <div className="my-10 w-full max-w-[380px] animate-fade-in">
            <h1 className="text-3xl font-bold leading-[1.14] tracking-tight text-ink sm:text-[2.2rem]">
              Konten berjalan otomatis, kendali tetap di tangan Anda.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Masuk untuk mengelola riset tren, kalender strategi, produksi AI, dan persetujuan publikasi.
            </p>

            {!online && (
              <div className="mt-5">
                <Alert tone="warning">
                  Backend belum terdeteksi. Pastikan server API berjalan sebelum masuk.
                </Alert>
              </div>
            )}

            {error && (
              <div className="mt-5">
                <Alert tone="danger">{error}</Alert>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div>
                <label htmlFor="login-username" className="mb-1.5 block text-xs font-semibold text-ink">
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Akun demo terdapat pada README.md"
                  required
                  className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder-ink-subtle shadow-card outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-400/25"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-ink">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    required
                    className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 pr-10 text-sm text-ink placeholder-ink-subtle shadow-card outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-400/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-ink-subtle transition hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {loading ? 'Memproses...' : 'Log In'}
              </button>
            </form>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-ink-subtle">
              Sistem multi-agent dengan gerbang persetujuan{' '}
              <span className="font-medium text-ink-muted">Human-in-the-Loop</span>.
            </p>
          </div>

          {/* Detached Bottom Bar */}
          <div className="flex w-full max-w-[380px] items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-xs shadow-card">
            <div className="min-w-0">
              <p className="truncate text-ink-muted">
                Akun demo terdapat pada <span className="font-mono font-semibold text-ink">README.md</span>
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink">
              <span
                className={`h-1.5 w-1.5 rounded-full ${online ? 'bg-success-500' : 'bg-danger-500'}`}
                aria-hidden="true"
              />
              {online ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Right Column: Bright Sky-Blue Arched Portal with Animated Telemetry */}
        <div className="relative hidden items-end justify-center px-8 pt-10 lg:col-span-6 lg:flex">
          <div className="relative h-[92%] w-full max-w-[540px] overflow-hidden rounded-t-[999px] border border-b-0 border-brand-200 bg-gradient-to-b from-brand-300 via-brand-500 to-brand-700 shadow-popover">
            {/* Softly blended portal artwork */}
            <img
              src="/login-portal.jpg"
              alt="Visualisasi Orkestrasi AI"
              className="animate-portal-breathe h-full w-full object-cover opacity-35 mix-blend-soft-light"
            />

            {/* Luminous top-light gradient overlay */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-800/45 via-transparent to-white/20"
              aria-hidden="true"
            />

            {/* Vertical light scan sweep */}
            <div
              className="animate-portal-scan pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-transparent via-white/30 to-transparent"
              aria-hidden="true"
            />

            {/* Hairline Crosshair Lines */}
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/35" />
              <div className="absolute inset-x-0 top-[46%] h-px bg-white/35" />
            </div>

            {/* Rotating Orbital SVG Rings */}
            <svg
              viewBox="0 0 400 400"
              className="animate-orbit pointer-events-none absolute left-1/2 top-[46%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 opacity-80"
              aria-hidden="true"
            >
              <circle
                cx="200"
                cy="200"
                r="148"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.25"
                strokeDasharray="5 9"
              />
            </svg>

            <svg
              viewBox="0 0 400 400"
              className="animate-orbit-reverse pointer-events-none absolute left-1/2 top-[46%] h-48 w-48 -translate-x-1/2 -translate-y-1/2 opacity-55"
              aria-hidden="true"
            >
              <circle
                cx="200"
                cy="200"
                r="110"
                fill="none"
                stroke="#EAF8FF"
                strokeWidth="1"
                strokeDasharray="2 6"
              />
            </svg>

            {/* Pulsing Target Reticle at Crosshair Center */}
            <div
              className="pointer-events-none absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              <span className="absolute -inset-2.5 animate-ping rounded-full bg-white/50" />
              <div className="relative h-4 w-4 rounded-sm border-2 border-white bg-brand-600 shadow-[0_0_14px_rgba(255,255,255,0.85)]" />
            </div>

            {/* Frosted Light Monospace Agent Telemetry Readout */}
            <div className="pointer-events-none absolute left-[53%] top-[48%] rounded-xl border border-white/70 bg-white/88 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-ink shadow-card backdrop-blur-md transition-all duration-500">
              <div>
                <span className="text-ink-muted">agent: </span>
                <span className="font-semibold text-ink">{activeTelemetry.agent}</span>
              </div>
              <div>
                <span className="text-ink-muted">tool: </span>
                <span className="font-semibold text-brand-700">{activeTelemetry.tool}</span>
              </div>
              <div>
                <span className="text-ink-muted">status: </span>
                <span className="font-semibold text-success-600">{activeTelemetry.status}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
