import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useState } from 'react';

const Navbar = () => {
  const { user, logout, isAuthenticated, getUserId } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Safe way to get user ID
  const userId = getUserId?.() || user?._id || user?.id;

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50 lg:hidden">
      <div className="container-custom">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="text-2xl font-bold text-violet-600">
            VRX
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center space-x-4">
              <Link to="/feed" className="text-gray-600 hover:text-violet-600 transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </Link>
              <Link to="/notifications" className="text-gray-600 hover:text-violet-600 transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </Link>
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-4">
              <Link to="/login" className="text-gray-600 hover:text-violet-600">
                Login
              </Link>
              <Link
                to="/signup"
                className="bg-violet-600 text-white px-4 py-2 rounded-xl hover:bg-violet-700 shadow-lg shadow-violet-200"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {isMenuOpen && isAuthenticated && (
          <div className="py-4 border-t">
            <div className="flex flex-col space-y-3">
              <Link
                to="/feed"
                className="text-gray-600 hover:text-violet-600 py-2"
                onClick={() => setIsMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                to="/notifications"
                className="text-gray-600 hover:text-violet-600 py-2"
                onClick={() => setIsMenuOpen(false)}
              >
                Notifications
              </Link>
              {userId && (
                <Link to={`/profile/${userId}`} className="text-gray-600 hover:text-violet-600 py-2">
                  Profile
                </Link>
              )}
              <Link to="/settings" className="text-gray-600 hover:text-violet-600 py-2">
                Settings
              </Link>
              <button
                onClick={handleLogout}
                className="text-red-500 hover:text-red-600 py-2 text-left"
              >
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;