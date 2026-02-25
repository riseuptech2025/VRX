import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const PostCard = ({ post, onUpdate }) => {
  const { user } = useAuth();
  const [isLiking, setIsLiking] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const handleLike = async () => {
    if (isLiking) return;
    
    setIsLiking(true);
    try {
      const response = await axios.post(`/posts/${post._id}/like`);
      post.likeCount = response.data.likeCount;
      post.likes = response.data.liked 
        ? [...post.likes, { user: user.id }]
        : post.likes.filter(like => like.user !== user.id);
      
      if (onUpdate) onUpdate(post);
    } catch (error) {
      toast.error('Failed to like post');
    } finally {
      setIsLiking(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      const response = await axios.post('/comments', {
        postId: post._id,
        content: comment
      });

      post.commentCount += 1;
      if (onUpdate) onUpdate(post);
      
      setComment('');
      toast.success('Comment added');
    } catch (error) {
      toast.error('Failed to add comment');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleVote = async (optionIndex) => {
    try {
      const response = await axios.post(`/posts/${post._id}/vote`, {
        optionIndex
      });

      post.pollResults = response.data.results;
      post.totalVotes = response.data.totalVotes;
      
      if (onUpdate) onUpdate(post);
      toast.success('Vote recorded');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to vote');
    }
  };

  const hasUserVoted = () => {
    if (post.type !== 'poll') return false;
    return post.pollOptions?.some(option =>
      option.votes?.some(vote => vote.user === user?.id)
    );
  };

  // Image Lightbox
  const ImageLightbox = ({ image, onClose }) => (
    <div 
      className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="relative max-w-7xl max-h-screen">
        <img
          src={image.url}
          alt="Full size"
          className="max-w-full max-h-screen object-contain"
        />
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-white bg-black bg-opacity-50 p-2 rounded-full hover:bg-opacity-70"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition p-6 mb-4">
        <div className="flex items-center mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-violet-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold">
            {post.author?.fullName?.charAt(0) || 'U'}
          </div>
          <div className="ml-3">
            <Link to={`/profile/${post.author?._id}`} className="font-semibold hover:text-violet-600">
              {post.author?.fullName}
            </Link>
            <p className="text-xs text-gray-500">
              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>

        {/* Post Content */}
        {post.content && (
          <div className="mb-4">
            <p className="text-gray-800 whitespace-pre-wrap">{post.content}</p>
          </div>
        )}

        {/* Media Gallery */}
        {post.media && post.media.length > 0 && (
          <div className={`mb-4 grid gap-2 ${
            post.media.length === 1 ? 'grid-cols-1' :
            post.media.length === 2 ? 'grid-cols-2' :
            'grid-cols-2 md:grid-cols-3'
          }`}>
            {post.media.map((media, index) => (
              <div
                key={index}
                className="relative cursor-pointer group"
                onClick={() => setSelectedImage(media)}
              >
                <img
                  src={media.url}
                  alt={`Post media ${index + 1}`}
                        className="w-full h-48 object-cover rounded-xl"
                />
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition rounded-xl" />
              </div>
            ))}
          </div>
        )}

        {/* Link Preview */}
        {post.linkPreview && (
          <a
            href={post.linkPreview.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block mb-4 p-4 border rounded-lg hover:shadow-md transition"
          >
            <div className="flex items-start space-x-4">
              {post.linkPreview.image && (
                <img
                  src={post.linkPreview.image}
                  alt={post.linkPreview.title}
                  className="w-24 h-24 object-cover rounded"
                  onError={(e) => e.target.style.display = 'none'}
                />
              )}
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-gray-900 truncate">
                  {post.linkPreview.title}
                </h4>
                <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                  {post.linkPreview.description}
                </p>
                <div className="flex items-center mt-2">
                  {post.linkPreview.favicon && (
                    <img
                      src={post.linkPreview.favicon}
                      alt=""
                      className="w-4 h-4 mr-2"
                      onError={(e) => e.target.style.display = 'none'}
                    />
                  )}
                  <span className="text-xs text-gray-500">
                    {post.linkPreview.siteName}
                  </span>
                </div>
              </div>
            </div>
          </a>
        )}

        {/* Poll Options with Images */}
        {post.type === 'poll' && (
          <div className="mt-4 space-y-3">
            {post.pollResults ? (
              // Show results
              post.pollResults.map((option, index) => (
                <div key={index} className="relative">
                  <div className="flex items-center space-x-3">
                    {post.pollOptions[index]?.image && (
                      <img
                        src={post.pollOptions[index].image.url}
                        alt={option.text}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                    )}
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium">{option.text}</span>
                        <span className="text-gray-600">
                          {option.votes} votes ({option.percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-violet-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${option.percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              // Show voting options
              post.pollOptions?.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleVote(index)}
                  disabled={hasUserVoted()}
                  className={`w-full flex items-center space-x-3 p-3 rounded-xl border transition ${
                    hasUserVoted()
                      ? 'bg-gray-50 border-gray-200 cursor-not-allowed'
                      : 'hover:bg-violet-50 hover:border-violet-300 border-gray-200'
                  }`}
                >
                  {option.image && (
                    <img
                      src={option.image.url}
                      alt={option.text}
                      className="w-12 h-12 object-cover rounded-lg"
                    />
                  )}
                  <span className="flex-1 text-left">{option.text}</span>
                </button>
              ))
            )}
            {hasUserVoted() && !post.pollResults && (
              <p className="text-sm text-gray-500 italic">You've voted in this poll</p>
            )}
          </div>
        )}

        {/* Post Actions */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t">
          <button
            onClick={handleLike}
            disabled={isLiking}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition ${
              post.likes?.some(like => like.user === user?.id)
                ? 'text-red-500'
                : 'text-gray-600 hover:text-red-500'
            }`}
          >
            <svg className="w-5 h-5" fill={post.likes?.some(like => like.user === user?.id) ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            <span>{post.likeCount || 0}</span>
          </button>

          <button
            onClick={() => setShowComments(!showComments)}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl text-gray-600 hover:text-violet-600 transition"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <span>{post.commentCount || 0}</span>
          </button>

          <button className="flex items-center space-x-2 px-4 py-2 rounded-lg text-gray-600 hover:text-green-600 transition">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
          </button>
        </div>

        {/* Comments Section */}
        {showComments && (
          <div className="mt-4 pt-4 border-t animate-slide-up">
            <form onSubmit={handleComment} className="flex items-center space-x-2">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 input-field text-sm"
                disabled={isSubmittingComment}
              />
              <button
                type="submit"
                disabled={!comment.trim() || isSubmittingComment}
                className="px-4 py-2 bg-violet-600 text-white rounded-xl hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-lg shadow-violet-200"
              >
                {isSubmittingComment ? 'Posting...' : 'Post'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Image Lightbox */}
      {selectedImage && (
        <ImageLightbox
          image={selectedImage}
          onClose={() => setSelectedImage(null)}
        />
      )}
    </>
  );
};

export default PostCard;