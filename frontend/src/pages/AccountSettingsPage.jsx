import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import PasswordInput from '../components/PasswordInput';

const INPUT_CLS = 'border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent w-full';

export default function AccountSettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({ full_name: '', phone_number: '' });
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteErr, setDeleteErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    async function fetchMe() {
      try {
        const res = await api.get('/api/users/me');
        const u = res.data.user;
        setProfile({ full_name: u.full_name || '', phone_number: u.phone_number || '' });
      } catch {
        setProfileErr('Could not load account details.');
      }
    }
    fetchMe();
  }, []);

  async function handleProfileSave(e) {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSaving(true);
    try {
      const res = await api.put('/api/users/me', {
        full_name: profile.full_name,
        phone_number: profile.phone_number,
      });
      setProfileMsg('Profile updated successfully.');
      const updated = res.data.user;
      setProfile({ full_name: updated.full_name || '', phone_number: updated.phone_number || '' });
    } catch (err) {
      setProfileErr(err.response?.data?.error || 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordSave(e) {
    e.preventDefault();
    setPasswordMsg('');
    setPasswordErr('');
    if (passwords.new_password !== passwords.confirm_password) {
      setPasswordErr('New passwords do not match.');
      return;
    }
    if (passwords.new_password.length < 6) {
      setPasswordErr('New password must be at least 6 characters.');
      return;
    }
    setSavingPw(true);
    try {
      await api.put('/api/users/me', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      setPasswordMsg('Password changed successfully.');
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPasswordErr(err.response?.data?.error || 'Password change failed.');
    } finally {
      setSavingPw(false);
    }
  }

  async function handleDeleteAccount() {
    if (deleteConfirm !== 'DELETE') {
      setDeleteErr('Type DELETE exactly to confirm.');
      return;
    }
    setDeleting(true);
    setDeleteErr('');
    try {
      await api.delete('/api/users/me');
      logout();
      navigate('/');
    } catch (err) {
      setDeleteErr(err.response?.data?.error || 'Account deletion failed.');
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-10 mb-20 flex flex-col gap-6">
        <h1 className="text-xl font-bold text-gray-900">Account Settings</h1>

        {/* Profile section */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-gray-700">Profile details</h2>
          <form onSubmit={handleProfileSave} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Full name</label>
              <input type="text" value={profile.full_name} onChange={(e) => setProfile(p => ({ ...p, full_name: e.target.value }))} className={INPUT_CLS} />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Email</label>
              <input type="email" value={user?.email || ''} disabled className={`${INPUT_CLS} bg-gray-50 text-gray-400 cursor-not-allowed`} />
              <p className="text-xs text-gray-400">Email cannot be changed.</p>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Phone number</label>
              <input type="tel" value={profile.phone_number} onChange={(e) => setProfile(p => ({ ...p, phone_number: e.target.value }))} placeholder="0712 345 678" className={INPUT_CLS} />
            </div>
            {profileMsg && <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">{profileMsg}</p>}
            {profileErr && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{profileErr}</p>}
            <button type="submit" disabled={saving} className="self-start bg-emerald-700 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </div>

        {/* Password section */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-gray-700">Change password</h2>
          <form onSubmit={handlePasswordSave} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Current password</label>
              <PasswordInput
                value={passwords.current_password}
                onChange={(e) => setPasswords(p => ({ ...p, current_password: e.target.value }))}
                placeholder="••••••••"
                className={INPUT_CLS}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">New password</label>
              <PasswordInput
                value={passwords.new_password}
                onChange={(e) => setPasswords(p => ({ ...p, new_password: e.target.value }))}
                placeholder="••••••••"
                className={INPUT_CLS}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Confirm new password</label>
              <PasswordInput
                value={passwords.confirm_password}
                onChange={(e) => setPasswords(p => ({ ...p, confirm_password: e.target.value }))}
                placeholder="••••••••"
                className={INPUT_CLS}
              />
            </div>
            {passwordMsg && <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">{passwordMsg}</p>}
            {passwordErr && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{passwordErr}</p>}
            <button type="submit" disabled={savingPw} className="self-start bg-emerald-700 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60">
              {savingPw ? 'Changing…' : 'Change password'}
            </button>
          </form>
        </div>

        {/* Danger zone */}
        <div className="bg-white border border-red-200 rounded-xl p-6 flex flex-col gap-4">
          <h2 className="text-sm font-semibold text-red-600">Danger zone</h2>
          <p className="text-sm text-gray-500">Deactivating your account is permanent. Your listings, chat history, and ratings will remain in the system but your account will no longer be accessible.</p>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">Type <span className="font-mono font-bold">DELETE</span> to confirm</label>
            <input type="text" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} placeholder="DELETE" className={INPUT_CLS} />
          </div>
          {deleteErr && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{deleteErr}</p>}
          <button onClick={handleDeleteAccount} disabled={deleting || deleteConfirm !== 'DELETE'} className="self-start border border-red-300 text-red-600 px-5 py-2 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            {deleting ? 'Deactivating…' : 'Deactivate account'}
          </button>
        </div>
      </div>
    </div>
  );
}
