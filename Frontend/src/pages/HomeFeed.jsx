import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from '../utils/axios';
import PostCard from '../components/Posts/PostCard';
import CreatePost from '../components/Posts/CreatePost';
import Sidebar from '../components/Layout/Sidebar';
import TrendingWidget from '../components/Widgets/TrendingWidget';
import SuggestedUsers from '../components/Widgets/SuggestedUsers';
import toast from 'react-hot-toast';

const HomeFeed = () => {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchPosts();
  }, [page]);

  const fetchPosts = async () => {
    try {
      const response = await axios.get(`/posts/feed?page=${page}&limit=10`);
      
      if (page === 1) {
        setPosts(response.data.posts);
      } else {
        setPosts(prev => [...prev, ...response.data.posts]);
      }
      
      setHasMore(response.data.pagination.page < response.data.pagination.pages);
    } catch (error) {
      toast.error('Failed to load feed');
    } finally {
      setLoading(false);
    }
  };

  const handlePostCreated = (newPost) => {
    setPosts(prev => [newPost, ...prev]);
  };

  const handlePostUpdate = (updatedPost) => {
    setPosts(prev =>
      prev.map(post =>
        post._id === updatedPost._id ? updatedPost : post
      )
    );
  };

  const handleLoadMore = () => {
    if (hasMore && !loading) {
      setPage(prev => prev + 1);
    }
  };

  if (loading && page === 1) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="w-12 h-12 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      
      <div className="lg:ml-64">
        <div className="container-custom py-6">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-gradient-to-r from-violet-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg shadow-purple-200">
                  <h1 className="text-2xl font-bold mb-2">
                    Welcome back, {user?.fullName}! 
                  </h1>
                  <p className="opacity-90">
                    Share your thoughts, create polls, and engage with the community.
                  </p>
                </div>

                <CreatePost onPostCreated={handlePostCreated} />

                <div className="space-y-4">
                  {posts.map(post => (
                    <PostCard
                      key={post._id}
                      post={post}
                      onUpdate={handlePostUpdate}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="text-center mt-8">
                    <button
                      onClick={handleLoadMore}
                      disabled={loading}
                      className="px-6 py-2 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300 transition disabled:opacity-50"
                    >
                      {loading ? 'Loading...' : 'Load More'}
                    </button>
                  </div>
                )}

                {!hasMore && posts.length > 0 && (
                  <p className="text-center text-gray-500 mt-8">
                    You&apos;ve reached the end!
                  </p>
                )}
              </div>

              <div className="hidden lg:block space-y-6">
                <TrendingWidget />
                <SuggestedUsers />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeFeed;