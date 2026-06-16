import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">

        <Link to="/" className="text-xl font-bold text-emerald-700 tracking-tight">
          StrathMart
        </Link>

        <div className="flex items-center gap-4 text-sm">
          <Link to="/listings" className="text-gray-600 hover:text-emerald-700 transition-colors">
            Browse
          </Link>

          {!user && (
            <a
              href="#signin"
              className="bg-emerald-700 text-white px-4 py-2 rounded-lg hover:bg-emerald-800 transition-colors"
            >
              Sign In
            </a>
          )}

          {user && (role === 'seller') && (
            <>
              <Link to="/listings/my" className="text-gray-600 hover:text-emerald-700 transition-colors">
                My Listings
              </Link>
              <Link to="/listings/create" className="text-gray-600 hover:text-emerald-700 transition-colors">
                + List Item
              </Link>
            </>
          )}

          {user && role === 'admin' && (
            <Link to="/admin" className="text-gray-600 hover:text-emerald-700 transition-colors">
              Dashboard
            </Link>
          )}

          {user && (
            <>
              <Link
                to={`/profile/${user.id}`}
                className="text-gray-600 hover:text-emerald-700 transition-colors"
              >
                {user.full_name?.split(' ')[0]}
              </Link>
              <button
                onClick={handleLogout}
                className="text-gray-500 hover:text-red-600 transition-colors"
              >
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
