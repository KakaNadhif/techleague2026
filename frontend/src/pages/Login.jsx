import { useState } from 'react';
import { LogIn, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { Alert, Badge, Button, Card, Field, Input } from '../components/ui';

export default function Login({
  demoEnabled = true,
  demoAccounts = [],
  onLogin,
  onDemoLogin,
  online = true,
}) {
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('demo123');
  const [selectedRole, setSelectedRole] = useState('admin');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');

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

  const handleDemo = async (role = selectedRole) => {
    setError('');
    setDemoLoading(true);
    try {
      await onDemoLogin(role);
    } catch (err) {
      setError(err.message || 'Gagal masuk menggunakan akun demo.');
    } finally {
      setDemoLoading(false);
    }
  };

  const roles = demoAccounts.length
    ? demoAccounts
    : [
        { username: 'demo', role: 'admin', label: 'Demo Juri (Admin)' },
        { username: 'approver', role: 'approver', label: 'Marketing Lead (Approver)' },
        { username: 'editor', role: 'editor', label: 'Content Strategist (Editor)' },
      ];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">SOCIALFLOW AI</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Autonomous Multi-Agent untuk Operasional Media Sosial Enterprise
          </p>
        </div>

        {!online && (
          <Alert tone="warning">
            Backend belum terdeteksi. Pastikan server API berjalan sebelum masuk.
          </Alert>
        )}

        {error && <Alert tone="danger">{error}</Alert>}

        {demoEnabled && (
          <Card className="border-brand-200 bg-brand-50/40">
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-brand-700" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-ink">Akses Cepat Juri &amp; Demo</h2>
                </div>
                <Badge tone="brand">Tanpa API Key</Badge>
              </div>
              <p className="text-xs leading-relaxed text-ink-muted">
                Masuk langsung dengan satu klik menggunakan akun demo. Sesi token dibuat otomatis oleh server
                sehingga seluruh fitur riset, produksi, approval, dan publikasi langsung aktif.
              </p>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {roles.map((acc) => (
                  <button
                    key={acc.role}
                    type="button"
                    onClick={() => setSelectedRole(acc.role)}
                    className={`rounded-xl border px-2.5 py-2 text-left text-xs transition ${
                      selectedRole === acc.role
                        ? 'border-brand-500 bg-surface font-semibold text-brand-800 shadow-xs'
                        : 'border-line bg-surface/70 text-ink-muted hover:bg-surface'
                    }`}
                  >
                    <div className="capitalize">{acc.role}</div>
                    <div className="truncate text-[10px] text-ink-subtle">{acc.username}</div>
                  </button>
                ))}
              </div>

              <Button
                type="button"
                className="w-full justify-center"
                icon={ShieldCheck}
                loading={demoLoading}
                onClick={() => handleDemo(selectedRole)}
              >
                Masuk sebagai Akun Demo ({selectedRole})
              </Button>
            </div>
          </Card>
        )}

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">Masuk dengan Akun</h2>
              {demoEnabled && (
                <span className="text-[11px] text-ink-subtle">Demo: demo / demo123</span>
              )}
            </div>

            <Field label="Username" htmlFor="login-username">
              <Input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username"
                required
              />
            </Field>

            <Field label="Password" htmlFor="login-password">
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                required
              />
            </Field>

            <Button type="submit" variant="secondary" className="w-full justify-center" icon={LogIn} loading={loading}>
              Masuk
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
