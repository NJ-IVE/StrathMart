import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Icon, Stepper } from '../components/ui';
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
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-md mx-auto mt-12 mb-20 px-4">
          <div className="card p-8 flex flex-col gap-5">
            <div>
              <div className="mb-4"><Stepper current={1} /></div>
              <h1 className="h-display text-3xl md:text-4xl">Create a seller account</h1>
              <p className="text-sm text-muted mt-1">
                Already have an account?{' '}
                <Link to="/#signin" className="link">Sign in</Link>
              </p>
            </div>

            <form onSubmit={handleRegister} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="label">Full name</label>
                <input
                  type="text"
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                  placeholder="Idris Kulubi"
                  className="field"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="label">Strathmore email</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="idris@strathmore.edu"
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
                <p className="alert alert-error">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="btn btn-accent py-2.5"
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
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-md mx-auto mt-12 mb-20 px-4">
          <div className="card p-8 flex flex-col gap-5">
            <div>
              <div className="mb-4"><Stepper current={2} /></div>
              <h1 className="h-display text-3xl md:text-4xl">Upload your student ID</h1>
              <p className="text-sm text-muted mt-1">
                An admin will review the image to confirm active enrolment. The image is deleted immediately upon approval.
              </p>
            </div>

            <form onSubmit={handleUpload} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="label">Student ID photo</label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-ink/30 rounded-card bg-cream p-6 cursor-pointer hover:border-ink/50 transition-colors">
                  {preview ? (
                    <img src={preview} alt="ID preview" className="max-h-40 rounded-xl object-contain" />
                  ) : (
                    <>
                      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft text-ink mb-2"><Icon name="camera" size={22} /></span>
                      <span className="text-sm text-muted">Click to select image</span>
                      <span className="text-xs text-muted mt-1">JPEG or PNG, max 5 MB</span>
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
                  <p className="text-xs text-muted truncate">{file.name}</p>
                )}
              </div>

              {error && (
                <p className="alert alert-error">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading || !file}
                className="btn btn-accent py-2.5"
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
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-md mx-auto mt-20 mb-20 px-4">
        <div className="card p-8 flex flex-col items-center text-center gap-4">
          <div className="mb-1"><Stepper current={3} /></div>
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-soft text-ink"><Icon name="hourglass" size={28} /></span>
          <h2 className="h-display text-3xl">Application <span className="hand-underline">submitted</span></h2>
          <p className="text-sm text-muted leading-relaxed max-w-xs">
            Your student ID is under review. Once approved, you will receive an M-Pesa prompt for the refundable security deposit, after which your seller account will be activated.
          </p>
          <button
            onClick={() => navigate('/listings')}
            className="btn btn-ink mt-2"
          >
            Browse listings while you wait
          </button>
        </div>
      </div>
    </div>
  );
}
