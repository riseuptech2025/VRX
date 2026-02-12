import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const SplashScreen = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        navigate('/feed');
      } else {
        navigate('/login');
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [isAuthenticated, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
      <div className="text-center text-white animate-fade-in">
        <div className="mb-8">
          <div className="text-6xl font-bold mb-4">VRX<span className="text-yellow-300">Platform</span></div>
          <div className="text-xl opacity-90">Connect. Share. Engage.</div>
        </div>
        
        <div className="flex justify-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
        </div>
        
        <p className="mt-8 text-sm opacity-75">Loading amazing experience...</p>
      </div>
    </div>
  );
};

export default SplashScreen;