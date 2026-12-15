import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import PasswordInput from '../components/PasswordInput';

export default function BuyerRegisterPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone_number: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate('/listings', { replace: true });
  }, [user, navigate]);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = { full_name: form.full_name, email: form.email, password: form.password };
      if (form.phone_number.trim()) payload.phone_number = form.phone_number.trim();
      const res = await api.post('/api/auth/register/buyer', payload);
      const { token, user: userData } = res.data;
      login(token, userData);
      navigate('/listings');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-md mx-auto mt-12 mb-20 px-4">
        <div className="card p-8 flex flex-col gap-5">
          <div>
            <h1 className="h-display text-3xl md:text-4xl">Create a buyer account</h1>
            <p className="text-sm text-muted mt-1">
              Already have an account?{' '}
              <Link to="/#signin" className="link">
                Sign in
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="label">Full name</label>
              <input
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                required
                placeholder="Ada Okonkwo"
                className="field"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="label">Email</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="ada@strathmore.edu"
                className="field"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="label">Password</label>
              <PasswordInput
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={6}
                placeholder="••••••••"
                className="field"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="label">
                Phone number <span className="text-muted font-normal">(optional)</span>
              </label>
              <input
                type="tel"
                name="phone_number"
                value={form.phone_number}
                onChange={handleChange}
                placeholder="0712 345 678"
                className="field"
              />
            </div>

            {error && (
              <p className="alert alert-error">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-accent py-2.5"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="text-xs text-muted text-center leading-relaxed">
            By registering you confirm you are a currently enrolled Strathmore University student.
          </p>
        </div>
      </div>
    </div>
  );
}
