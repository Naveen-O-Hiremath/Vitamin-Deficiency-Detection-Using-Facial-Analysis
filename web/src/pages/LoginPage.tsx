import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { api, setTokens } from '@/lib/api';
import { Disclaimer } from '@/components/Disclaimer';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('demo@example.com');
  const [password, setPassword] = useState('demo12345');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await api.register(email, password, name || undefined);
      }
      const tokens = await api.login(email, password);
      setTokens(tokens.access_token, tokens.refresh_token);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100 p-4 dark:from-slate-950 dark:to-slate-900">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Activity className="mx-auto h-10 w-10 text-brand-600" />
          <h1 className="mt-2 text-2xl font-bold">VDD Platform</h1>
          <p className="text-sm text-slate-500">Vitamin Deficiency Detection via Facial Analysis</p>
        </div>
        <form onSubmit={submit} className="card p-6 space-y-4">
          <h2 className="text-lg font-semibold">{isRegister ? 'Create account' : 'Sign in'}</h2>
          {isRegister && (
            <input className="input" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          )}
          <input className="input" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Please wait…' : isRegister ? 'Register' : 'Sign in'}
          </button>
          <button type="button" className="text-sm text-brand-600 w-full" onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? 'Already have an account? Sign in' : 'Need an account? Register'}
          </button>
        </form>
        <Disclaimer />
        <p className="text-center text-xs text-slate-500">
          Demo: demo@example.com / demo12345
        </p>
      </div>
    </div>
  );
}

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('access_token');
  if (!token) return <Link to="/login" />;
  return <>{children}</>;
}
