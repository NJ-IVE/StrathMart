import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { Icon } from '../components/ui';
import api from '../services/api';

const CATEGORIES = ['Textbooks', 'Electronics', 'Clothing', 'Services', 'Food', 'Other'];
const CONDITIONS = [
  { label: 'New', value: 'new' },
  { label: 'Used', value: 'used' },
  { label: 'Refurbished', value: 'refurbished' },
];

const INPUT_CLS = 'field';

function InputField({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

export default function CreateListingPage() {
  const { listingId } = useParams();
  const isEditMode = Boolean(listingId);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    category: CATEGORIES[0],
    condition: 'used',
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [fetchError, setFetchError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [prefetching, setPrefetching] = useState(isEditMode);

  useEffect(() => {
    if (!isEditMode) return;
    async function prefetch() {
      try {
        const res = await api.get(`/api/listings/${listingId}`);
        const l = res.data.listing || res.data;
        setForm({
          title: l.title || '',
          description: l.description || '',
          price: l.price !== undefined ? String(l.price) : '',
          category: l.category || CATEGORIES[0],
          condition: l.condition || 'used',
        });
      } catch {
        setFetchError('Could not load listing for editing.');
      } finally {
        setPrefetching(false);
      }
    }
    prefetch();
  }, [isEditMode, listingId]);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleFileChange(e) {
    const selected = Array.from(e.target.files);
    const valid = selected.filter((f) => {
      if (!['image/jpeg', 'image/png'].includes(f.type)) return false;
      if (f.size > 5 * 1024 * 1024) return false;
      return true;
    });
    const combined = [...files, ...valid].slice(0, 5);
    setFiles(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
    if (valid.length < selected.length) {
      setError('Some files were skipped — only JPEG or PNG under 5 MB are accepted.');
    }
  }

  function removeFile(index) {
    const updated = files.filter((_, i) => i !== index);
    setFiles(updated);
    setPreviews(updated.map((f) => URL.createObjectURL(f)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.price) {
      setError('Title, description, and price are required.');
      return;
    }
    if (Number(form.price) <= 0) {
      setError('Price must be greater than zero.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      if (isEditMode) {
        await api.put(`/api/listings/${listingId}`, {
          title: form.title.trim(),
          description: form.description.trim(),
          price: Number(form.price),
          category: form.category,
          condition: form.condition,
        });
        navigate(`/listings/${listingId}`);
      } else {
        const formData = new FormData();
        formData.append('title', form.title.trim());
        formData.append('description', form.description.trim());
        formData.append('price', Number(form.price));
        formData.append('category', form.category);
        formData.append('condition', form.condition);
        files.forEach((f) => formData.append('images', f));
        await api.post('/api/listings', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        navigate('/listings/my');
      }
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || '';
      if (
        msg.toLowerCase().includes('deposit') ||
        msg.toLowerCase().includes('publish') ||
        msg.toLowerCase().includes('can_publish')
      ) {
        setError('Your seller account is not yet activated. Complete your M-Pesa security deposit to start listing.');
      } else {
        setError(msg || (isEditMode ? 'Update failed. Please try again.' : 'Could not create listing. Please try again.'));
      }
    } finally {
      setLoading(false);
    }
  }

  if (prefetching) {
    return (
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-12 animate-pulse flex flex-col gap-4">
          <div className="h-6 bg-soft rounded w-1/3" />
          <div className="h-10 bg-soft rounded" />
          <div className="h-24 bg-soft rounded" />
          <div className="h-10 bg-soft rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="min-h-screen bg-cream">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <p className="text-sm text-muted">{fetchError}</p>
          <button onClick={() => navigate('/listings/my')} className="mt-4 text-sm link">
            Back to my listings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-10 mb-20">
        <h1 className="h-display text-3xl md:text-4xl mb-6">
          {isEditMode ? 'Edit listing' : 'Create a listing'}
        </h1>

        <form onSubmit={handleSubmit} className="card p-6 flex flex-col gap-5">

          <InputField label="Title">
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              placeholder="e.g. Introduction to Economics textbook"
              className={INPUT_CLS}
            />
          </InputField>

          <InputField label="Description">
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              required
              rows={4}
              placeholder="Describe the item — condition details, edition, included accessories…"
              className={`${INPUT_CLS} resize-none`}
            />
          </InputField>

          <InputField label="Price (KSh)">
            <input
              type="number"
              name="price"
              value={form.price}
              onChange={handleChange}
              required
              min="1"
              step="1"
              placeholder="500"
              className={INPUT_CLS}
            />
          </InputField>

          <div className="grid grid-cols-2 gap-4">
            <InputField label="Category">
              <select name="category" value={form.category} onChange={handleChange} className={INPUT_CLS}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </InputField>
            <InputField label="Condition">
              <select name="condition" value={form.condition} onChange={handleChange} className={INPUT_CLS}>
                {CONDITIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </InputField>
          </div>

          {!isEditMode && (
            <InputField label={`Images (${files.length}/5)`}>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-ink/30 rounded-card bg-cream p-6 cursor-pointer hover:border-ink/50 transition-colors">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft text-ink mb-2"><Icon name="camera" size={22} /></span>
                <span className="text-sm text-muted">Click to add photos</span>
                <span className="text-xs text-muted mt-0.5">JPEG or PNG, max 5 MB each, up to 5 images</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={files.length >= 5}
                />
              </label>
              {previews.length > 0 && (
                <div className="flex gap-2 flex-wrap mt-2">
                  {previews.map((src, i) => (
                    <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border border-line">
                      <img src={src} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="absolute top-0.5 right-0.5 bg-danger text-white rounded-full w-5 h-5 flex items-center justify-center text-xs leading-none"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </InputField>
          )}

          {isEditMode && (
            <p className="text-xs text-muted bg-cream border border-line rounded-xl px-3 py-2">
              Images cannot be changed after a listing is posted.
            </p>
          )}

          {error && (
            <p className="alert alert-error">{error}</p>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate(isEditMode ? `/listings/${listingId}` : '/listings/my')}
              className="btn btn-ghost flex-1 py-2.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn btn-accent flex-1 py-2.5 text-sm"
            >
              {loading ? (isEditMode ? 'Saving…' : 'Publishing…') : (isEditMode ? 'Save changes' : 'Publish listing')}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
