import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sandboxOtp, setSandboxOtp] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim()) { setError('Enter your email address.'); return; }
    setError(''); setLoading(true);
    try {
      const res = await api.post('/api/auth/forgot-password', { email: email.trim() });
      if (res.data.otp) setSandboxOtp(res.data.otp);
      navigate('/reset-password', { state: { email: email.trim(), sandboxOtp: res.data.otp } });
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-md mx-auto mt-16 mb-20 px-4">
        <div className="card p-8 flex flex-col gap-5">
          <div>
            <h1 className="h-display text-3xl md:text-4xl">Reset your password</h1>
            <p className="text-sm text-muted mt-1">
              Enter your email and we will generate a reset code.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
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
            {error && <p className="alert alert-error">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-accent py-2.5"
            >
              {loading ? 'Sending…' : 'Get reset code'}
            </button>
          </form>
          <p className="text-sm text-center text-muted">
            Remembered it?{' '}
            <Link to="/#signin" className="link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
