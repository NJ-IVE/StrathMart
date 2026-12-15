import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import PasswordInput from '../components/PasswordInput';
import { Bunting, Icon, StallIllustration } from '../components/ui';

const FEATURES = [
  {
    title: 'Verified sellers only',
    description: 'Every seller submits a current student ID for manual admin review before listing anything. Alumni and external actors cannot access the platform.',
    icon: 'shield',
  },
  {
    title: 'M-Pesa payments',
    description: 'Pay directly through M-Pesa without leaving the platform. A refundable seller security deposit backs every transaction.',
    icon: 'phone',
  },
  {
    title: 'Real-time chat',
    description: 'Negotiate prices and confirm details in a dedicated chat thread for each listing. Send a payment request directly from the conversation.',
    icon: 'chat',
  },
];

export default function LandingPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (user) navigate('/listings', { replace: true });
  }, [user, navigate]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', { email, password });
      const { token, user: userData } = res.data;
      login(token, userData, rememberMe);
      if (userData.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/listings');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 pt-12 pb-16 md:pt-16 md:pb-20 grid gap-10 md:grid-cols-[1.1fr_1fr] items-center">
          <div className="flex flex-col items-start gap-6">
            <span className="sticker">
              <Icon name="shield" size={15} /> Strathmore students only
            </span>
            <h1 className="h-display text-5xl md:text-7xl">
              Buy and sell within your{' '}
              <span className="hand-underline whitespace-nowrap">campus</span> community
            </h1>
            <p className="text-muted max-w-md text-base md:text-lg leading-relaxed">
              StrathMart connects currently enrolled Strathmore students through a verified marketplace — textbooks, electronics, services, and more.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href="/listings"
                onClick={(e) => { e.preventDefault(); navigate('/listings'); }}
                className="btn btn-accent px-6"
              >
                Browse listings <Icon name="arrowRight" size={18} />
              </a>
              <a
                href="/register/seller"
                onClick={(e) => { e.preventDefault(); navigate('/register/seller'); }}
                className="btn btn-ink px-6"
              >
                Register as seller
              </a>
            </div>
          </div>
          <div className="relative">
            <div className="card-soft relative overflow-hidden rounded-[32px] bg-mint px-4 pt-6">
              <Bunting className="absolute inset-x-0 top-0 h-12 w-full" />
              <StallIllustration className="relative mt-6 w-full" />
            </div>
            <span className="sticker-accent absolute -bottom-4 left-6 rotate-[-4deg] text-base">
              Karibu!
            </span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-6 flex flex-col gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink text-cream">
                <Icon name={f.icon} size={22} />
              </span>
              <h3 className="text-xl font-bold text-ink">{f.title}</h3>
              <p className="text-muted text-sm leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sign In */}
      <section id="signin" className="max-w-6xl mx-auto px-4 pb-24 scroll-mt-24">
        <div className="max-w-md mx-auto card p-8 flex flex-col gap-6 shadow-float">
          <div>
            <h2 className="h-display text-4xl">
              <span className="hand-underline">Sign in</span>
            </h2>
            <p className="text-sm text-muted mt-3">
              No account?{' '}
              <a href="/register/buyer" onClick={(e) => { e.preventDefault(); navigate('/register/buyer'); }} className="link">
                Register as a buyer
              </a>
              {' · '}
              <a href="/forgot-password" onClick={(e) => { e.preventDefault(); navigate('/forgot-password'); }} className="text-muted underline-offset-4 hover:text-ink hover:underline">
                Forgot password?
              </a>
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="label">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@strathmore.edu"
                className="field"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="label">Password</label>
              <PasswordInput
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="field"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-ink rounded"
              />
              <span className="text-sm text-muted">Remember me</span>
            </label>

            {error && (
              <p className="alert alert-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-accent"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
