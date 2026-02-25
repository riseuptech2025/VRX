import { useState, useRef } from 'react';
import axios from '../../utils/axios';
import toast from 'react-hot-toast';

const CreatePost = ({ onPostCreated }) => {
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState('text');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollImages, setPollImages] = useState([null, null]);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaPreviews, setMediaPreviews] = useState([]);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkPreview, setLinkPreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);
  const fileInputRef = useRef(null);
  const pollImageInputs = useRef([]);

  const handleAddPollOption = () => {
    if (pollOptions.length < 5) {
      setPollOptions([...pollOptions, '']);
      setPollImages([...pollImages, null]);
    }
  };

  const handlePollOptionChange = (index, value) => {
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    setPollOptions(newOptions);
  };

  const handlePollImageUpload = (index, e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newImages = [...pollImages];
        newImages[index] = {
          file,
          preview: reader.result
        };
        setPollImages(newImages);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePollImage = (index) => {
    const newImages = [...pollImages];
    newImages[index] = null;
    setPollImages(newImages);
    if (pollImageInputs.current[index]) {
      pollImageInputs.current[index].value = '';
    }
  };

  const handleMediaUpload = (e) => {
    const files = Array.from(e.target.files);
    
    // Validate file count
    if (mediaFiles.length + files.length > 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }

    // Validate each file
    files.forEach(file => {
      if (!file.type.startsWith('image/')) {
        toast.error('Only image files are allowed');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size should be less than 5MB');
        return;
      }
    });

    // Create previews
    const newMediaFiles = [...mediaFiles, ...files];
    const newPreviews = files.map(file => URL.createObjectURL(file));
    
    setMediaFiles(newMediaFiles);
    setMediaPreviews([...mediaPreviews, ...newPreviews]);
  };

  const handleRemoveMedia = (index) => {
    URL.revokeObjectURL(mediaPreviews[index]);
    const newFiles = [...mediaFiles];
    const newPreviews = [...mediaPreviews];
    newFiles.splice(index, 1);
    newPreviews.splice(index, 1);
    setMediaFiles(newFiles);
    setMediaPreviews(newPreviews);
  };

  const handleLinkPreview = async () => {
    if (!linkUrl) return;
    
    setIsFetchingPreview(true);
    try {
      const response = await axios.get('/posts/link-preview', {
        params: { url: linkUrl }
      });
      setLinkPreview(response.data.linkPreview);
    } catch (error) {
      toast.error('Failed to fetch link preview');
    } finally {
      setIsFetchingPreview(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (postType === 'text' && !content.trim() && mediaFiles.length === 0) {
      toast.error('Please enter content or add media');
      return;
    }

    if (postType === 'poll') {
      const validOptions = pollOptions.filter(opt => opt.trim());
      if (validOptions.length < 2) {
        toast.error('Please add at least 2 poll options');
        return;
      }
    }

    setIsLoading(true);
    
    try {
      const formData = new FormData();
      
      // Add basic fields
      formData.append('type', postType);
      if (content) formData.append('content', content);
      
      // Add media files
      mediaFiles.forEach(file => {
        formData.append('media', file);
      });
      
      // Add link URL
      if (linkUrl) {
        formData.append('linkUrl', linkUrl);
      }
      
      // Add poll options with images
      if (postType === 'poll') {
        const options = pollOptions
          .map((opt, index) => {
            if (!opt.trim()) return null;
            return {
              text: opt.trim(),
              image: pollImages[index]?.preview || null
            };
          })
          .filter(Boolean);
        
        formData.append('pollOptions', JSON.stringify(options));
      }

      const response = await axios.post('/posts', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      toast.success('Post created successfully!');
      
      // Reset form
      setContent('');
      setMediaFiles([]);
      setMediaPreviews([]);
      setPollOptions(['', '']);
      setPollImages([null, null]);
      setLinkUrl('');
      setLinkPreview(null);
      setPostType('text');
      
      if (onPostCreated) {
        onPostCreated(response.data.post);
      }
    } catch (error) {
      console.error('Create post error:', error);
      toast.error(error.response?.data?.message || 'Failed to create post');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white/80 backdrop-blur-md border border-white/20 rounded-2xl shadow-lg shadow-purple-100/50 p-6 mb-6">
      <form onSubmit={handleSubmit}>
        <div className="flex space-x-2 mb-4 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setPostType('text')}
            className={`flex-1 py-2 px-4 rounded-xl transition whitespace-nowrap ${
              postType === 'text'
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Text Post
          </button>
          <button
            type="button"
            onClick={() => setPostType('media')}
            className={`flex-1 py-2 px-4 rounded-xl transition whitespace-nowrap ${
              postType === 'media'
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Images/Video
          </button>
          <button
            type="button"
            onClick={() => setPostType('link')}
            className={`flex-1 py-2 px-4 rounded-xl transition whitespace-nowrap ${
              postType === 'link'
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Link
          </button>
          <button
            type="button"
            onClick={() => setPostType('poll')}
            className={`flex-1 py-2 px-4 rounded-xl transition whitespace-nowrap ${
              postType === 'poll'
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-200'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Create Poll
          </button>
        </div>

        {/* Post Content */}
        {(postType === 'text' || postType === 'media' || postType === 'poll') && (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              postType === 'poll' 
                ? "Ask a question..." 
                : postType === 'media' 
                ? "Write a caption..." 
                : "What's on your mind?"
            }
            className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none resize-none"
            rows="3"
            maxLength="5000"
          />
        )}

        {/* Media Upload Section */}
        {postType === 'media' && (
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Upload Images (Max 5)
              </label>
              <span className="text-xs text-gray-500">
                {mediaFiles.length}/5 files
              </span>
            </div>
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleMediaUpload}
              accept="image/*"
              multiple
              className="hidden"
            />
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {/* Media Previews */}
              {mediaPreviews.map((preview, index) => (
                <div key={index} className="relative group">
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveMedia(index)}
                    className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
              
              {/* Upload Button */}
              {mediaFiles.length < 5 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current.click()}
                  className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-600 hover:border-blue-500 hover:text-blue-500 transition"
                >
                  <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-sm">Add Image</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Link Post Section */}
        {postType === 'link' && (
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Enter URL
            </label>
            <div className="flex space-x-2">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                className="flex-1 input-field"
              />
              <button
                type="button"
                onClick={handleLinkPreview}
                disabled={!linkUrl || isFetchingPreview}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
              >
                {isFetchingPreview ? 'Fetching...' : 'Preview'}
              </button>
            </div>
            
            {/* Link Preview */}
            {linkPreview && (
              <div className="mt-4 p-4 border rounded-lg hover:shadow-md transition">
                <div className="flex items-start space-x-4">
                  {linkPreview.image && (
                    <img
                      src={linkPreview.image}
                      alt={linkPreview.title}
                      className="w-24 h-24 object-cover rounded"
                      onError={(e) => e.target.style.display = 'none'}
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 truncate">
                      {linkPreview.title}
                    </h4>
                    <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                      {linkPreview.description}
                    </p>
                    <div className="flex items-center mt-2">
                      {linkPreview.favicon && (
                        <img
                          src={linkPreview.favicon}
                          alt=""
                          className="w-4 h-4 mr-2"
                          onError={(e) => e.target.style.display = 'none'}
                        />
                      )}
                      <span className="text-xs text-gray-500">
                        {linkPreview.siteName}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Poll Options with Images */}
        {postType === 'poll' && (
          <div className="mt-4 space-y-4">
            {pollOptions.map((option, index) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => handlePollOptionChange(index, e.target.value)}
                    placeholder={`Option ${index + 1}`}
                    className="flex-1 input-field"
                    maxLength="100"
                  />
                  {pollOptions.length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        const newOptions = pollOptions.filter((_, i) => i !== index);
                        const newImages = pollImages.filter((_, i) => i !== index);
                        setPollOptions(newOptions);
                        setPollImages(newImages);
                      }}
                      className="text-red-500 hover:text-red-700 p-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
                
                {/* Poll Option Image Upload */}
                <div className="flex items-center space-x-2 ml-2">
                  <input
                    type="file"
                    ref={el => pollImageInputs.current[index] = el}
                    onChange={(e) => handlePollImageUpload(index, e)}
                    accept="image/*"
                    className="hidden"
                  />
                  
                  {pollImages[index] ? (
                    <div className="relative">
                      <img
                        src={pollImages[index].preview}
                        alt={`Option ${index + 1}`}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePollImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => pollImageInputs.current[index]?.click()}
                      className="text-sm text-violet-600 hover:text-violet-700 flex items-center"
                    >
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Add Image
                    </button>
                  )}
                </div>
              </div>
            ))}
            
            {pollOptions.length < 5 && (
              <button
                type="button"
                onClick={handleAddPollOption}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center"
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Option
              </button>
            )}
          </div>
        )}

        {/* Submit Button */}
        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-2 bg-violet-600 text-white rounded-xl hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center shadow-lg shadow-violet-200"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Posting...
              </>
            ) : (
              'Create Post'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreatePost;