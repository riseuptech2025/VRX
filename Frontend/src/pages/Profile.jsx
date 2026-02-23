import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from '../utils/axios';
import PostCard from '../components/Posts/PostCard';
import FollowButton from '../components/Follow/FollowButton';
import FollowList from '../components/Follow/FollowList';
import toast from 'react-hot-toast';

const Profile = () => {
  const { userId } = useParams();
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: '',
    bio: '',
    avatar: ''
  });

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`/users/${userId}`);
      setProfile(response.data.user);
      setPosts(response.data.user.posts || []);
      setEditForm({
        fullName: response.data.user.fullName || '',
        bio: response.data.user.bio || '',
        avatar: response.data.user.avatar || ''
      });
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const response = await axios.patch('/users/profile', editForm);
      setProfile(response.data.user);
      setIsEditing(false);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  const handlePostUpdate = (updatedPost) => {
    setPosts(prev =>
      prev.map(post =>
        post._id === updatedPost._id ? updatedPost : post
      )
    );
  };

  const handleFollowChange = (data) => {
    // Update follower/following counts
    setProfile(prev => ({
      ...prev,
      followerCount: data.followerCount,
      followingCount: data.followingCount,
      isFollowing: data.isFollowing
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container-custom py-12 text-center">
        <h2 className="text-2xl font-bold text-gray-900">Profile not found</h2>
      </div>
    );
  }

  const isOwnProfile = currentUser?.id === userId;

  return (
    <div className="container-custom py-6">
      <div className="max-w-2xl mx-auto">
        {/* Profile Header */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
          <div className="h-32 bg-gradient-to-r from-blue-500 to-purple-600"></div>
          
          <div className="px-6 pb-6">
            <div className="flex justify-between items-start -mt-12">
              <div className="flex items-end">
                <div className="w-24 h-24 bg-white rounded-full p-1">
                  <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white text-3xl font-bold">
                    {profile.fullName?.charAt(0) || 'U'}
                  </div>
                </div>
                <div className="ml-4 mb-2">
                  <h1 className="text-2xl font-bold text-gray-900">
                    {profile.fullName}
                  </h1>
                  <p className="text-gray-600">
                    Member since {new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </p>
                </div>
              </div>
              
              {isOwnProfile ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="mt-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                >
                  Edit Profile
                </button>
              ) : (
                <div className="mt-4">
                  <FollowButton
                    userId={userId}
                    onFollowChange={handleFollowChange}
                  />
                </div>
              )}
            </div>

            {/* Bio */}
            {profile.bio && (
              <p className="mt-4 text-gray-700">{profile.bio}</p>
            )}

            {/* Profile Stats - Clickable */}
            <div className="flex space-x-6 mt-6 pt-6 border-t">
              <div>
                <span className="text-2xl font-bold text-gray-900">{profile.postCount || 0}</span>
                <span className="text-gray-600 ml-2">Posts</span>
              </div>
              
              <button
                onClick={() => setShowFollowers(true)}
                className="text-left hover:text-blue-600 transition"
              >
                <span className="text-2xl font-bold text-gray-900">{profile.followerCount || 0}</span>
                <span className="text-gray-600 ml-2">Followers</span>
              </button>
              
              <button
                onClick={() => setShowFollowing(true)}
                className="text-left hover:text-blue-600 transition"
              >
                <span className="text-2xl font-bold text-gray-900">{profile.followingCount || 0}</span>
                <span className="text-gray-600 ml-2">Following</span>
              </button>
            </div>

            {/* Contact Info (if visible) */}
            {(profile.email || profile.contactNumber) && (
              <div className="mt-4 pt-4 border-t">
                {profile.email && (
                  <p className="text-gray-600 flex items-center">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {profile.email}
                  </p>
                )}
                {profile.contactNumber && (
                  <p className="text-gray-600 flex items-center mt-1">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    {profile.contactNumber}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Private Account Notice */}
        {profile.isPrivate && !profile.isFollowing && !isOwnProfile && (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center mb-6">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">This account is private</h3>
            <p className="text-gray-600 mb-4">Follow this account to see their posts</p>
            <FollowButton userId={userId} onFollowChange={handleFollowChange} />
          </div>
        )}

        {/* User's Posts */}
        {(!profile.isPrivate || profile.isFollowing || isOwnProfile) && (
          <div className="mt-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Posts</h2>
            
            {posts.length > 0 ? (
              <div className="space-y-4">
                {posts.map(post => (
                  <PostCard
                    key={post._id}
                    post={post}
                    onUpdate={handlePostUpdate}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm p-8 text-center">
                <p className="text-gray-600">No posts yet</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Followers Modal */}
      {showFollowers && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="w-full max-w-md mx-4">
            <FollowList
              userId={userId}
              type="followers"
              onClose={() => setShowFollowers(false)}
            />
          </div>
        </div>
      )}

      {/* Following Modal */}
      {showFollowing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="w-full max-w-md mx-4">
            <FollowList
              userId={userId}
              type="following"
              onClose={() => setShowFollowing(false)}
            />
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
            <h2 className="text-xl font-bold mb-4">Edit Profile</h2>
            
            <form onSubmit={handleEditSubmit}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    className="input-field"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bio
                  </label>
                  <textarea
                    value={editForm.bio}
                    onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                    className="input-field"
                    rows="3"
                    maxLength="500"
                  />
                </div>
                
                <div className="flex space-x-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 btn-primary"
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;