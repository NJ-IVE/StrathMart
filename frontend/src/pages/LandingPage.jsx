import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import PasswordInput from '../components/PasswordInput';

const FEATURES = [
  {
    title: 'Verified Sellers Only',
    description: 'Every seller submits a current student ID for manual admin review before listing anything. Alumni and external actors cannot access the platform.',
    icon: '🛡️',
  },
  {
    title: 'M-Pesa Payments',
    description: 'Pay directly through M-Pesa without leaving the platform. A refundable seller security deposit backs every transaction.',
    icon: '💳',
  },
  {
    title: 'Real-Time Chat',
    description: 'Negotiate prices and confirm details in a dedicated chat thread for each listing. Send a payment request directly from the conversation.',
    icon: '💬',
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
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-4 py-20 flex flex-col items-center text-center gap-6">
          <span className="text-xs font-semibold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
            Strathmore University — Students Only
          </span>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 leading-tight">
            Buy and sell within<br className="hidden md:block" /> your campus community
          </h1>
          <p className="text-gray-500 max-w-xl text-base">
            StrathMart connects currently enrolled Strathmore students through a verified marketplace — textbooks, electronics, services, and more.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <a
              href="/listings"
              onClick={(e) => { e.preventDefault(); navigate('/listings'); }}
              className="bg-emerald-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-800 transition-colors"
            >
              Browse Listings
            </a>
            <a
              href="/register/seller"
              onClick={(e) => { e.preventDefault(); navigate('/register/seller'); }}
              className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-medium hover:border-emerald-700 hover:text-emerald-700 transition-colors"
            >
              Register as Seller
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col gap-3">
              <span className="text-2xl">{f.icon}</span>
              <h3 className="font-semibold text-gray-900 text-base">{f.title}</h3>
              <p className="text-gray-500 text-sm leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Sign In */}
      <section id="signin" className="max-w-6xl mx-auto px-4 pb-20">
        <div className="max-w-md mx-auto bg-white border border-gray-200 rounded-xl p-8 flex flex-col gap-5">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Sign in to StrathMart</h2>
            <p className="text-sm text-gray-500 mt-1">
              No account?{' '}
              <a href="/register/buyer" onClick={(e) => { e.preventDefault(); navigate('/register/buyer'); }} className="text-emerald-700 hover:underline">
                Register as a buyer
              </a>
              {' · '}
              <a href="/forgot-password" onClick={(e) => { e.preventDefault(); navigate('/forgot-password'); }} className="text-gray-400 hover:text-emerald-700 hover:underline">
                Forgot password?
              </a>
            </p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@strathmore.edu"
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Password</label>
              <PasswordInput
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent w-full"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 rounded"
              />
              <span className="text-sm text-gray-600">Remember me</span>
            </label>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-700 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
