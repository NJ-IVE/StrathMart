import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import RatingStars from '../components/RatingStars';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';

export default function UserProfilePage() {
  const { userId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isOwnProfile = user?.id === userId;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchRatings() {
      try {
        const res = await api.get(`/api/ratings/${userId}`);
        setData(res.data);
      } catch {
        setError('Could not load this profile.');
      } finally {
        setLoading(false);
      }
    }
    fetchRatings();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-12 animate-pulse flex flex-col gap-4">
          <div className="h-16 w-16 bg-gray-200 rounded-full" />
          <div className="h-6 bg-gray-200 rounded w-1/3" />
          <div className="h-4 bg-gray-200 rounded w-1/4" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <p className="text-sm text-gray-500">{error}</p>
          <button onClick={() => navigate('/listings')} className="mt-4 text-sm text-emerald-700 hover:underline">
            Back to listings
          </button>
        </div>
      </div>
    );
  }

  // Field names match getUserRatings: average_score, total_ratings (snake_case)
  const ratings = data?.ratings || [];
  const averageScore = data?.average_score ?? null;
  const totalRatings = data?.total_ratings ?? ratings.length;
  // Attempt to get display name from ratings data or auth context
  const displayName = isOwnProfile
    ? (user?.full_name || 'Your Profile')
    : (ratings[0]?.ratee_name || ratings[0]?.full_name || 'Strathmore Student');

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-10 mb-20">

        {/* Profile header */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col gap-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xl flex-shrink-0">
              {displayName[0]?.toUpperCase() || '?'}
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">{displayName}</h1>
              {averageScore !== null && totalRatings > 0 ? (
                <div className="flex items-center gap-2 mt-1">
                  <RatingStars score={averageScore} showNumber />
                  <span className="text-xs text-gray-400">({totalRatings} {totalRatings === 1 ? 'rating' : 'ratings'})</span>
                </div>
              ) : (
                <p className="text-xs text-gray-400 mt-1">No ratings yet</p>
              )}
            </div>
          </div>
          {isOwnProfile && user?.role === 'seller' && (
            <button
              onClick={() => navigate('/listings/my')}
              className="self-start text-sm text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-lg hover:bg-emerald-50 transition-colors"
            >
              View my listings
            </button>
          )}
        </div>

        {/* Ratings list */}
        <h2 className="text-sm font-semibold text-gray-700 mb-3">
          {totalRatings > 0 ? `${totalRatings} ${totalRatings === 1 ? 'rating' : 'ratings'} received` : 'No ratings yet'}
        </h2>

        {ratings.length === 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
            <span className="text-3xl">⭐</span>
            <p className="mt-3 text-sm text-gray-400">No ratings have been left yet.</p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {ratings.map((r) => (
            <div key={r.rating_id} className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 text-xs font-semibold">
                    {(r.rater_name || '?')[0]?.toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-gray-800">
                    {r.rater_name || 'Anonymous'}
                  </span>
                </div>
                <RatingStars score={r.score} />
              </div>
              {r.comment && (
                <p className="text-sm text-gray-600 leading-relaxed pl-9">{r.comment}</p>
              )}
              <p className="text-xs text-gray-400 pl-9">
                {new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
