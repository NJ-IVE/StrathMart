import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Icon } from '../components/ui';
import api from '../services/api';
import PasswordInput from '../components/PasswordInput';

const INPUT_CLS = 'field';

export default function ResetPasswordPage() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: state?.email || '',
    otp: state?.sandboxOtp || '',
    new_password: '',
    confirm_password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  function handleChange(e) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.new_password !== form.confirm_password) {
      setError('Passwords do not match.'); return;
    }
    if (form.new_password.length < 6) {
      setError('Password must be at least 6 characters.'); return;
    }
    setError(''); setLoading(true);
    try {
      await api.post('/api/auth/reset-password', {
        email: form.email.trim(),
        otp: form.otp.trim(),
        new_password: form.new_password,
      });
      setSuccess(true);
      setTimeout(() => navigate('/'), 2500);
    } catch (err) {
      setError(err.response?.data?.error || 'Reset failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-md mx-auto mt-16 px-4">
          <div className="card p-8 text-center flex flex-col items-center gap-3">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft text-ink"><Icon name="check" size={28} /></span>
            <h2 className="h-display text-3xl">Password reset</h2>
            <p className="text-sm text-muted">Redirecting you to sign in…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-md mx-auto mt-16 mb-20 px-4">
        <div className="card p-8 flex flex-col gap-5">
          <div>
            <h1 className="h-display text-3xl md:text-4xl">Enter reset code</h1>
            <p className="text-sm text-muted mt-1">Check your email for the 6-digit code.</p>
          </div>

          {state?.sandboxOtp && (
            <div className="bg-paleyellow border border-caution/40 rounded-xl px-3 py-2">
              <p className="text-xs text-caution-text font-medium">Sandbox mode — your code is:</p>
              <p className="text-lg font-mono font-bold text-caution-text mt-0.5">{state.sandboxOtp}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="label">Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} required className={INPUT_CLS} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="label">Reset code</label>
              <input type="text" name="otp" value={form.otp} onChange={handleChange} required maxLength={6} placeholder="123456" className={INPUT_CLS} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="label">New password</label>
              <PasswordInput
                name="new_password"
                value={form.new_password}
                onChange={handleChange}
                required
                minLength={6}
                placeholder="••••••••"
                className={INPUT_CLS}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="label">Confirm new password</label>
              <PasswordInput
                name="confirm_password"
                value={form.confirm_password}
                onChange={handleChange}
                required
                placeholder="••••••••"
                className={INPUT_CLS}
              />
            </div>
            {error && <p className="alert alert-error">{error}</p>}
            <button type="submit" disabled={loading} className="btn btn-accent py-2.5">
              {loading ? 'Resetting…' : 'Reset password'}
            </button>
          </form>
          <p className="text-sm text-center text-muted">
            <Link to="/forgot-password" className="link">Request a new code</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
