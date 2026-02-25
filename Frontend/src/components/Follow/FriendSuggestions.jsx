import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../../utils/axios';
import FollowButton from './FollowButton';

const FriendSuggestions = () => {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    try {
      const response = await axios.get('/follow/suggestions?limit=5');
      setSuggestions(response.data.suggestions);
    } catch (error) {
      console.error('Failed to load suggestions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowChange = (userId, data) => {
    // Remove from suggestions if followed
    if (data.isFollowing) {
      setSuggestions(prev => prev.filter(user => user._id !== userId));
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          {[1, 2, 3].map(i => (
            <div key={i} className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (suggestions.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-4">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">People You May Know</h3>
      
      <div className="space-y-4">
        {suggestions.map(user => (
          <div key={user._id} className="flex items-center justify-between">
            <Link
              to={`/profile/${user._id}`}
              className="flex items-center space-x-3 flex-1 min-w-0"
            >
              <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
                {user.fullName?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 truncate">
                  {user.fullName}
                </p>
                <p className="text-sm text-gray-500">
                  {user.followerCount} followers
                </p>
              </div>
            </Link>
            
            <div className="ml-2">
              <FollowButton
                userId={user._id}
                onFollowChange={(data) => handleFollowChange(user._id, data)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FriendSuggestions;