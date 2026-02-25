import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../../utils/axios';
import FollowButton from './FollowButton';
import toast from 'react-hot-toast';

const FollowList = ({ userId, type, onClose }) => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, [userId, type, page]);

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`/follow/${userId}/${type}?page=${page}&limit=20`);
      
      if (page === 1) {
        setUsers(response.data[type]);
      } else {
        setUsers(prev => [...prev, ...response.data[type]]);
      }
      
      setHasMore(response.data.pagination.page < response.data.pagination.pages);
    } catch (error) {
      toast.error(`Failed to load ${type}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = () => {
    if (hasMore && !loading) {
      setPage(prev => prev + 1);
    }
  };

  const handleFollowChange = (updatedUser) => {
    // Update user in list
    setUsers(prev =>
      prev.map(u =>
        u._id === updatedUser._id ? { ...u, ...updatedUser } : u
      )
    );
  };

  if (loading && page === 1) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm max-h-96 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="p-4 border-b flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-900">
          {type === 'followers' ? 'Followers' : 'Following'}
        </h3>
        <button
          onClick={onClose}
          className="text-gray-500 hover:text-gray-700"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Users List */}
      <div className="overflow-y-auto flex-1">
        {users.length > 0 ? (
          <div className="divide-y">
            {users.map(user => (
              <div key={user._id} className="p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <Link
                    to={`/profile/${user._id}`}
                    className="flex items-center space-x-3 flex-1 min-w-0"
                    onClick={onClose}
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
                  
                  <div className="ml-4 flex-shrink-0">
                    <FollowButton
                      userId={user._id}
                      onFollowChange={(data) => handleFollowChange({
                        ...user,
                        isFollowing: data.isFollowing
                      })}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">No {type} yet</p>
          </div>
        )}

        {/* Load More */}
        {hasMore && (
          <div className="p-4 text-center">
            <button
              onClick={handleLoadMore}
              disabled={loading}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium disabled:opacity-50"
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FollowList;