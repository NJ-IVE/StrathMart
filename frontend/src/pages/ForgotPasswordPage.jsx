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
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-md mx-auto mt-16 mb-20 px-4">
        <div className="bg-white border border-gray-200 rounded-xl p-8 flex flex-col gap-5">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Reset your password</h1>
            <p className="text-sm text-gray-500 mt-1">
              Enter your email and we will generate a reset code.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-700 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60"
            >
              {loading ? 'Sending…' : 'Get reset code'}
            </button>
          </form>
          <p className="text-sm text-center text-gray-500">
            Remembered it?{' '}
            <Link to="/#signin" className="text-emerald-700 hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
