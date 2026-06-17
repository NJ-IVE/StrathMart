import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import PasswordInput from '../components/PasswordInput';

export default function SellerRegisterPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone_number: '' });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && step === 1) navigate('/listings', { replace: true });
  }, [user, step, navigate]);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleFileChange(e) {
    const selected = e.target.files[0];
    if (!selected) return;
    if (!['image/jpeg', 'image/png'].includes(selected.type)) {
      setError('Only JPEG or PNG files are accepted.');
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setError('File must be under 5 MB.');
      return;
    }
    setError('');
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        full_name: form.full_name,
        email: form.email,
        password: form.password,
      };
      if (form.phone_number.trim()) payload.phone_number = form.phone_number.trim();
      const res = await api.post('/api/auth/register/seller', payload);
      const { token, user: userData } = res.data;
      login(token, userData);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!file) {
      setError('Please select your student ID image before continuing.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('student_id', file);
      await api.post('/api/seller/upload-id', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // ── Step 1: Registration form ───────────────────────────────────────────────
  if (step === 1) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-md mx-auto mt-12 mb-20 px-4">
          <div className="bg-white border border-gray-200 rounded-xl p-8 flex flex-col gap-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
                <span className="bg-emerald-700 text-white rounded-full w-5 h-5 flex items-center justify-center font-semibold">1</span>
                <span className="text-gray-300">─────</span>
                <span className="border border-gray-200 rounded-full w-5 h-5 flex items-center justify-center text-gray-400">2</span>
                <span className="text-gray-300">─────</span>
                <span className="border border-gray-200 rounded-full w-5 h-5 flex items-center justify-center text-gray-400">3</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900">Create a seller account</h1>
              <p className="text-sm text-gray-500 mt-1">
                Already have an account?{' '}
                <Link to="/#signin" className="text-emerald-700 hover:underline">Sign in</Link>
              </p>
            </div>

            <form onSubmit={handleRegister} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">Full name</label>
                <input
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                  placeholder="Idris Kulubi"
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">Strathmore email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="idris@strathmore.edu"
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">Password</label>
                <PasswordInput
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  placeholder="••••••••"
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent w-full"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-700">
                  Phone number <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="tel"
                  name="phone_number"
                  value={form.phone_number}
                  onChange={handleChange}
                  placeholder="0712 345 678"
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
              </div>
              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="bg-emerald-700 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating account…' : 'Continue'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ── Step 2: Student ID upload ───────────────────────────────────────────────
  if (step === 2) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-md mx-auto mt-12 mb-20 px-4">
          <div className="bg-white border border-gray-200 rounded-xl p-8 flex flex-col gap-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
                <span className="bg-emerald-700 text-white rounded-full w-5 h-5 flex items-center justify-center font-semibold">✓</span>
                <span className="text-emerald-300">─────</span>
                <span className="bg-emerald-700 text-white rounded-full w-5 h-5 flex items-center justify-center font-semibold">2</span>
                <span className="text-gray-300">─────</span>
                <span className="border border-gray-200 rounded-full w-5 h-5 flex items-center justify-center text-gray-400">3</span>
              </div>
              <h1 className="text-xl font-bold text-gray-900">Upload your student ID</h1>
              <p className="text-sm text-gray-500 mt-1">
                An admin will review the image to confirm active enrolment. The image is deleted immediately upon approval.
              </p>
            </div>

            <form onSubmit={handleUpload} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-700">Student ID photo</label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl p-6 cursor-pointer hover:border-emerald-500 transition-colors">
                  {preview ? (
                    <img src={preview} alt="ID preview" className="max-h-40 rounded-lg object-contain" />
                  ) : (
                    <>
                      <span className="text-2xl mb-2">📷</span>
                      <span className="text-sm text-gray-500">Click to select image</span>
                      <span className="text-xs text-gray-400 mt-1">JPEG or PNG, max 5 MB</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {file && (
                  <p className="text-xs text-gray-500 truncate">{file.name}</p>
                )}
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading || !file}
                className="bg-emerald-700 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? 'Uploading…' : 'Submit for review'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ── Step 3: Pending approval ────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-md mx-auto mt-20 mb-20 px-4">
        <div className="bg-white border border-gray-200 rounded-xl p-8 flex flex-col items-center text-center gap-4">
          <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
            <span className="bg-emerald-700 text-white rounded-full w-5 h-5 flex items-center justify-center font-semibold">✓</span>
            <span className="text-emerald-300">─────</span>
            <span className="bg-emerald-700 text-white rounded-full w-5 h-5 flex items-center justify-center font-semibold">✓</span>
            <span className="text-emerald-300">─────</span>
            <span className="bg-emerald-700 text-white rounded-full w-5 h-5 flex items-center justify-center font-semibold">3</span>
          </div>
          <span className="text-4xl">⏳</span>
          <h2 className="text-lg font-semibold text-gray-900">Application submitted</h2>
          <p className="text-sm text-gray-500 leading-relaxed max-w-xs">
            Your student ID is under review. Once approved, you will receive an M-Pesa prompt for the refundable security deposit, after which your seller account will be activated.
          </p>
          <button
            onClick={() => navigate('/listings')}
            className="mt-2 text-sm text-emerald-700 hover:underline"
          >
            Browse listings while you wait
          </button>
        </div>
      </div>
    </div>
  );
}
