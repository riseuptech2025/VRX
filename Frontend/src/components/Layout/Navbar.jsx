import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useState, useEffect } from 'react';
import axios from '../../utils/axios';

const Navbar = () => {
  const { user, isAuthenticated, getUserId } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [pendingRequests, setPendingRequests] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPendingRequests();
    }
  }, [isAuthenticated]);

  const fetchPendingRequests = async () => {
    try {
      const response = await axios.get('/follow/requests');
      setPendingRequests(response.data.requests.length);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    }
  };

  // Safe way to get user ID
  const userId = getUserId?.() || user?._id || user?.id;

  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="container-custom">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="text-2xl font-bold text-blue-600">
            VRX
          </Link>

          {isAuthenticated ? (
            <>
              {/* Desktop Menu */}
              <div className="hidden md:flex items-center space-x-6">
                <Link to="/feed" className="text-gray-600 hover:text-blue-600 transition">
                  Home
                </Link>
                
                {/* Notifications with Requests Indicator */}
                <Link to="/notifications" className="text-gray-600 hover:text-blue-600 transition relative">
                  Notifications
                  {pendingRequests > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {pendingRequests}
                    </span>
                  )}
                </Link>
                
                {userId && (
                  <Link to={`/profile/${userId}`} className="text-gray-600 hover:text-blue-600 transition">
                    Profile
                  </Link>
                )}
                <Link to="/settings" className="text-gray-600 hover:text-blue-600 transition">
                  Settings
                </Link>
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="md:hidden text-gray-600 relative"
              >
                {pendingRequests > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {pendingRequests}
                  </span>
                )}
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </>
          ) : (
            <div className="flex items-center space-x-4">
              <Link to="/login" className="text-gray-600 hover:text-blue-600">
                Login
              </Link>
              <Link
                to="/signup"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && isAuthenticated && (
          <div className="md:hidden py-4 border-t animate-slide-up">
            <div className="flex flex-col space-y-3">
              <Link
                to="/feed"
                className="text-gray-600 hover:text-blue-600 py-2"
                onClick={() => setIsMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                to="/notifications"
                className="text-gray-600 hover:text-blue-600 py-2 flex items-center justify-between"
                onClick={() => setIsMenuOpen(false)}
              >
                Notifications
                {pendingRequests > 0 && (
                  <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1">
                    {pendingRequests} pending
                  </span>
                )}
              </Link>
              {userId && (
                <Link
                  to={`/profile/${userId}`}
                  className="text-gray-600 hover:text-blue-600 py-2"
                  onClick={() => setIsMenuOpen(false)}
                >
                  Profile
                </Link>
              )}
              <Link
                to="/settings"
                className="text-gray-600 hover:text-blue-600 py-2"
                onClick={() => setIsMenuOpen(false)}
              >
                Settings
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;