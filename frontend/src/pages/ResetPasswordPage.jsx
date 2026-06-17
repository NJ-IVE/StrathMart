import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../services/api';
import PasswordInput from '../components/PasswordInput';

const INPUT_CLS = 'border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent w-full';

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
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-md mx-auto mt-16 px-4">
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center flex flex-col items-center gap-3">
            <span className="text-4xl">✅</span>
            <h2 className="text-lg font-semibold text-gray-900">Password reset</h2>
            <p className="text-sm text-gray-500">Redirecting you to sign in…</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-md mx-auto mt-16 mb-20 px-4">
        <div className="bg-white border border-gray-200 rounded-xl p-8 flex flex-col gap-5">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Enter reset code</h1>
            <p className="text-sm text-gray-500 mt-1">Check your email for the 6-digit code.</p>
          </div>

          {state?.sandboxOtp && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-3 py-2">
              <p className="text-xs text-yellow-700 font-medium">Sandbox mode — your code is:</p>
              <p className="text-lg font-mono font-bold text-yellow-800 mt-0.5">{state.sandboxOtp}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} required className={INPUT_CLS} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Reset code</label>
              <input type="text" name="otp" value={form.otp} onChange={handleChange} required maxLength={6} placeholder="123456" className={INPUT_CLS} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">New password</label>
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
              <label className="text-sm font-medium text-gray-700">Confirm new password</label>
              <PasswordInput
                name="confirm_password"
                value={form.confirm_password}
                onChange={handleChange}
                required
                placeholder="••••••••"
                className={INPUT_CLS}
              />
            </div>
            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
            <button type="submit" disabled={loading} className="bg-emerald-700 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60">
              {loading ? 'Resetting…' : 'Reset password'}
            </button>
          </form>
          <p className="text-sm text-center text-gray-500">
            <Link to="/forgot-password" className="text-emerald-700 hover:underline">Request a new code</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
