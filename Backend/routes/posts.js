const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const { upload, bufferToBase64 } = require('../middleware/upload');
const { uploadImage, uploadMultipleImages, deleteImage, getPublicIdFromUrl } = require('../services/cloudinaryService');
const Post = require('../models/Post');
const User = require('../models/User'); // ← THIS IS MISSING - ADD THIS LINE
const Notification = require('../models/Notification');
const axios = require('axios');
const cheerio = require('cheerio');

// Helper function to fetch link preview
const fetchLinkPreview = async (url) => {
  try {
    const response = await axios.get(url, {
      timeout: 5000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SocialMediaBot/1.0)'
      }
    });
    
    const html = response.data;
    const $ = cheerio.load(html);
    
    const title = $('meta[property="og:title"]').attr('content') || 
                  $('title').text() || 
                  url;
    
    const description = $('meta[property="og:description"]').attr('content') || 
                        $('meta[name="description"]').attr('content') || 
                        '';
    
    const image = $('meta[property="og:image"]').attr('content') || 
                  $('meta[name="twitter:image"]').attr('content') || 
                  '';
    
    const siteName = $('meta[property="og:site_name"]').attr('content') || 
                     new URL(url).hostname;
    
    const favicon = $('link[rel="icon"]').attr('href') || 
                    $('link[rel="shortcut icon"]').attr('href') || 
                    `${new URL(url).origin}/favicon.ico`;
    
    return {
      url,
      title,
      description,
      image,
      siteName,
      favicon: favicon.startsWith('http') ? favicon : `${new URL(url).origin}${favicon}`
    };
  } catch (error) {
    console.error('Link preview error:', error);
    return {
      url,
      title: url,
      description: '',
      image: '',
      siteName: new URL(url).hostname,
      favicon: ''
    };
  }
};

// @route   GET /api/posts/feed
// @desc    Get paginated feed posts from followed users
// @access  Private
router.get('/feed', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    console.log(`📄 Fetching feed - Page: ${page}, Limit: ${limit}`);

    // Get current user with following list
    const currentUser = await User.findById(req.user.id);
    
    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Safely get following array
    const following = currentUser.following || [];
    
    // Build query - show posts from followed users and own posts
    const query = { 
      isActive: true,
      $or: [
        { author: { $in: following } },
        { author: req.user.id } // Include own posts
      ]
    };

    const posts = await Post.find(query)
      .populate('author', 'fullName email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Post.countDocuments(query);

    // Calculate poll results for each post
    const postsWithResults = posts.map(post => {
      if (post.type === 'poll' && post.pollOptions) {
        const totalVotes = post.pollOptions.reduce(
          (sum, option) => sum + (option.votes?.length || 0), 
          0
        );
        
        post.pollResults = post.pollOptions.map(option => ({
          text: option.text,
          votes: option.votes?.length || 0,
          percentage: totalVotes > 0 
            ? Number(((option.votes?.length || 0) / totalVotes * 100).toFixed(1)) 
            : 0,
          image: option.image || null
        }));
        
        post.totalVotes = totalVotes;
      }
      return post;
    });

    console.log(`✅ Found ${posts.length} posts`);

    res.status(200).json({
      success: true,
      posts: postsWithResults,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Error fetching feed:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching feed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @route   GET /api/posts
// @desc    Get all posts (alternative endpoint)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const posts = await Post.find({ isActive: true })
      .populate('author', 'fullName email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments({ isActive: true });

    res.status(200).json({
      success: true,
      posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching posts:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching posts'
    });
  }
});

// @route   GET /api/posts/:postId
// @desc    Get single post
// @access  Private
router.get('/:postId', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId)
      .populate('author', 'fullName email avatar')
      .populate({
        path: 'comments',
        match: { isActive: true, parentComment: null },
        populate: [
          { path: 'author', select: 'fullName email avatar' },
          {
            path: 'replies',
            populate: { path: 'author', select: 'fullName email avatar' }
          }
        ]
      });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Calculate poll results if it's a poll
    if (post.type === 'poll' && post.pollOptions) {
      const totalVotes = post.pollOptions.reduce(
        (sum, option) => sum + (option.votes?.length || 0), 
        0
      );
      
      post.pollResults = post.pollOptions.map(option => ({
        text: option.text,
        votes: option.votes?.length || 0,
        percentage: totalVotes > 0 
          ? Number(((option.votes?.length || 0) / totalVotes * 100).toFixed(1)) 
          : 0,
        image: option.image || null
      }));
      
      post.totalVotes = totalVotes;
    }

    res.status(200).json({
      success: true,
      post
    });
  } catch (error) {
    console.error('Error fetching post:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching post'
    });
  }
});

// @route   POST /api/posts
// @desc    Create post with media support
// @access  Private
router.post('/', protect, upload.array('media', 5), async (req, res) => {
  try {
    const { type, content, pollOptions, linkUrl, tags, mentions } = req.body;
    
    const postData = {
      author: req.user.id,
      type: type || 'text',
      content: content || '',
      tags: tags ? JSON.parse(tags) : [],
      mentions: mentions ? JSON.parse(mentions) : []
    };

    // Handle media uploads
    if (req.files && req.files.length > 0) {
      const mediaFiles = req.files.map(file => bufferToBase64(file));
      const uploadedMedia = await uploadMultipleImages(mediaFiles, 'posts');
      postData.media = uploadedMedia.map(media => ({
        url: media.url,
        publicId: media.publicId,
        type: 'image',
        width: media.width,
        height: media.height
      }));
      postData.type = 'media';
    }

    // Handle link preview
    if (linkUrl) {
      const linkPreview = await fetchLinkPreview(linkUrl);
      postData.linkPreview = linkPreview;
      postData.type = 'link';
    }

    // Handle poll with optional images
    if (type === 'poll' && pollOptions) {
      const options = typeof pollOptions === 'string' 
        ? JSON.parse(pollOptions) 
        : pollOptions;
      
      postData.pollOptions = await Promise.all(options.map(async (opt) => {
        const optionData = { text: opt.text, votes: [] };
        
        // Upload poll option image if exists
        if (opt.image) {
          try {
            const uploadedImage = await uploadImage(opt.image, 'poll-options');
            optionData.image = {
              url: uploadedImage.url,
              publicId: uploadedImage.publicId,
              type: 'image',
              width: uploadedImage.width,
              height: uploadedImage.height
            };
          } catch (imageError) {
            console.error('Poll option image upload error:', imageError);
          }
        }
        
        return optionData;
      }));
      
      postData.type = 'poll';
    }

    const post = await Post.create(postData);
    await post.populate('author', 'fullName email avatar');

    res.status(201).json({
      success: true,
      post
    });
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating post',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @route   POST /api/posts/:postId/like
// @desc    Like/Unlike post
// @access  Private
router.post('/:postId/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const hasLiked = post.likes.some(like => like.user.toString() === req.user.id);

    if (hasLiked) {
      // Unlike
      post.likes = post.likes.filter(like => like.user.toString() !== req.user.id);
      post.likeCount = post.likes.length;
    } else {
      // Like
      post.likes.push({ user: req.user.id });
      post.likeCount = post.likes.length;

      // Create notification
      if (post.author.toString() !== req.user.id) {
        await Notification.create({
          recipient: post.author,
          sender: req.user.id,
          type: 'like',
          post: post._id,
          message: 'liked your post'
        });
      }
    }

    await post.save();

    res.status(200).json({
      success: true,
      liked: !hasLiked,
      likeCount: post.likeCount
    });
  } catch (error) {
    console.error('Error toggling like:', error);
    res.status(500).json({
      success: false,
      message: 'Error toggling like'
    });
  }
});

// @route   POST /api/posts/:postId/vote
// @desc    Vote on poll
// @access  Private
router.post('/:postId/vote', protect, [
  body('optionIndex').isInt({ min: 0 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const post = await Post.findById(req.params.postId);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    if (post.type !== 'poll') {
      return res.status(400).json({
        success: false,
        message: 'This post is not a poll'
      });
    }

    const { optionIndex } = req.body;

    if (optionIndex >= post.pollOptions.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid poll option'
      });
    }

    // Check if user already voted
    let hasVoted = false;
    post.pollOptions.forEach(option => {
      if (option.votes.some(vote => vote.user.toString() === req.user.id)) {
        hasVoted = true;
      }
    });

    if (hasVoted) {
      return res.status(400).json({
        success: false,
        message: 'You have already voted in this poll'
      });
    }

    // Add vote
    post.pollOptions[optionIndex].votes.push({ user: req.user.id });
    await post.save();

    // Calculate results
    const totalVotes = post.pollOptions.reduce((sum, opt) => sum + opt.votes.length, 0);
    const results = post.pollOptions.map(opt => ({
      text: opt.text,
      votes: opt.votes.length,
      percentage: totalVotes > 0 ? Number(((opt.votes.length / totalVotes) * 100).toFixed(1)) : 0,
      image: opt.image || null
    }));

    // Create notification
    if (post.author.toString() !== req.user.id) {
      await Notification.create({
        recipient: post.author,
        sender: req.user.id,
        type: 'vote',
        post: post._id,
        message: 'voted on your poll'
      });
    }

    res.status(200).json({
      success: true,
      results,
      totalVotes
    });
  } catch (error) {
    console.error('Error voting on poll:', error);
    res.status(500).json({
      success: false,
      message: 'Error voting on poll'
    });
  }
});

// @route   PUT /api/posts/:postId/media
// @desc    Add media to existing post
// @access  Private
router.put('/:postId/media', protect, upload.array('media', 5), async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this post'
      });
    }

    if (req.files && req.files.length > 0) {
      const mediaFiles = req.files.map(file => bufferToBase64(file));
      const uploadedMedia = await uploadMultipleImages(mediaFiles, 'posts');
      
      const newMedia = uploadedMedia.map(media => ({
        url: media.url,
        publicId: media.publicId,
        type: 'image',
        width: media.width,
        height: media.height
      }));
      
      post.media.push(...newMedia);
      post.type = 'media';
      await post.save();
    }

    res.status(200).json({
      success: true,
      media: post.media
    });
  } catch (error) {
    console.error('Error adding media:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding media'
    });
  }
});

// @route   DELETE /api/posts/:postId/media/:mediaId
// @desc    Delete media from post
// @access  Private
router.delete('/:postId/media/:mediaId', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.postId);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to edit this post'
      });
    }

    const media = post.media.id(req.params.mediaId);
    if (media) {
      await deleteImage(media.publicId);
      post.media.pull(req.params.mediaId);
      await post.save();
    }

    res.status(200).json({
      success: true,
      message: 'Media deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting media:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting media'
    });
  }
});

// @route   GET /api/posts/link-preview
// @desc    Get link preview
// @access  Private
router.get('/link-preview', protect, async (req, res) => {
  try {
    const { url } = req.query;
    
    if (!url) {
      return res.status(400).json({
        success: false,
        message: 'URL is required'
      });
    }

    const linkPreview = await fetchLinkPreview(url);
    
    res.status(200).json({
      success: true,
      linkPreview
    });
  } catch (error) {
    console.error('Error fetching link preview:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching link preview'
    });
  }
});

module.exports = router;