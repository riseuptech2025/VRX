import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';

const FollowButton = ({ userId, onFollowChange }) => {
  const { user } = useAuth();
  const [followStatus, setFollowStatus] = useState({
    isFollowing: false,
    isFollower: false,
    requestSent: false,
    requestPending: false,
    isPrivate: false,
    loading: true,
    actionLoading: false
  });

  useEffect(() => {
    if (userId && userId !== user?.id) {
      fetchFollowStatus();
    } else {
      setFollowStatus(prev => ({ ...prev, loading: false }));
    }
  }, [userId, user?.id]);

  const fetchFollowStatus = async () => {
    try {
      const response = await axios.get(`/follow/${userId}/status`);
      setFollowStatus({
        isFollowing: response.data.isFollowing,
        isFollower: response.data.isFollower,
        requestSent: response.data.requestSent,
        requestPending: response.data.requestPending,
        isPrivate: response.data.isPrivate,
        loading: false,
        actionLoading: false
      });
    } catch (error) {
      console.error('Error fetching follow status:', error);
      setFollowStatus(prev => ({ ...prev, loading: false }));
    }
  };

  const handleFollow = async () => {
    if (followStatus.actionLoading) return;
    
    setFollowStatus(prev => ({ ...prev, actionLoading: true }));
    
    try {
      const response = await axios.post(`/follow/${userId}`);
      
      if (response.data.requestPending) {
        setFollowStatus(prev => ({
          ...prev,
          requestSent: true,
          actionLoading: false
        }));
        toast.success('Follow request sent');
      } else {
        setFollowStatus(prev => ({
          ...prev,
          isFollowing: response.data.isFollowing,
          actionLoading: false
        }));
        toast.success(response.data.isFollowing ? 'Followed successfully' : 'Unfollowed successfully');
      }
      
      if (onFollowChange) {
        onFollowChange(response.data);
      }
    } catch (error) {
      console.error('Follow error:', error);
      toast.error(error.response?.data?.message || 'Failed to process request');
      setFollowStatus(prev => ({ ...prev, actionLoading: false }));
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await axios.put(`/follow/requests/${requestId}`, { status: 'accepted' });
      toast.success('Follow request accepted');
      fetchFollowStatus(); // Refresh status
    } catch (error) {
      toast.error('Failed to accept request');
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await axios.put(`/follow/requests/${requestId}`, { status: 'rejected' });
      toast.success('Follow request rejected');
      fetchFollowStatus(); // Refresh status
    } catch (error) {
      toast.error('Failed to reject request');
    }
  };

  // Don't show button for own profile
  if (userId === user?.id || followStatus.loading) {
    return null;
  }

  // Different button states
  if (followStatus.requestPending) {
    return (
      <div className="flex space-x-2">
        <button
          onClick={() => handleAcceptRequest(followStatus.requestId)}
          disabled={followStatus.actionLoading}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium disabled:opacity-50"
        >
          Accept
        </button>
        <button
          onClick={() => handleRejectRequest(followStatus.requestId)}
          disabled={followStatus.actionLoading}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-medium disabled:opacity-50"
        >
          Reject
        </button>
      </div>
    );
  }

  if (followStatus.requestSent) {
    return (
      <button
        disabled
        className="px-4 py-2 bg-gray-400 text-white rounded-lg cursor-not-allowed text-sm font-medium"
      >
        Request Sent
      </button>
    );
  }

  if (followStatus.isFollowing) {
    return (
      <button
        onClick={handleFollow}
        disabled={followStatus.actionLoading}
        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition text-sm font-medium disabled:opacity-50 flex items-center"
      >
        {followStatus.actionLoading ? (
          <>
            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-700" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Unfollowing...
          </>
        ) : (
          'Following'
        )}
      </button>
    );
  }

  // Default follow button
  return (
    <button
      onClick={handleFollow}
      disabled={followStatus.actionLoading}
      className={`px-4 py-2 rounded-lg transition text-sm font-medium disabled:opacity-50 flex items-center ${
        followStatus.isPrivate
          ? 'bg-yellow-600 text-white hover:bg-yellow-700'
          : 'bg-blue-600 text-white hover:bg-blue-700'
      }`}
    >
      {followStatus.actionLoading ? (
        <>
          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          {followStatus.isPrivate ? 'Sending...' : 'Following...'}
        </>
      ) : (
        followStatus.isPrivate ? 'Follow Request' : 'Follow'
      )}
    </button>
  );
};

export default FollowButton;