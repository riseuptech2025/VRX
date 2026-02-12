const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Notification = require('../models/Notification');

// Create comment
router.post('/', protect, [
  body('postId').isMongoId(),
  body('content').notEmpty().trim(),
  body('parentCommentId').optional().isMongoId()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { postId, content, parentCommentId } = req.body;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const comment = await Comment.create({
      post: postId,
      author: req.user.id,
      content,
      parentComment: parentCommentId || null
    });

    // Update post comment count
    post.commentCount += 1;
    await post.save();

    // If it's a reply, add to parent comment's replies
    if (parentCommentId) {
      const parentComment = await Comment.findById(parentCommentId);
      if (parentComment) {
        parentComment.replies.push(comment._id);
        await parentComment.save();
      }
    }

    await comment.populate('author', 'fullName email avatar');

    // Create notification
    const notificationRecipient = parentCommentId 
      ? (await Comment.findById(parentCommentId)).author 
      : post.author;

    if (notificationRecipient.toString() !== req.user.id) {
      await Notification.create({
        recipient: notificationRecipient,
        sender: req.user.id,
        type: parentCommentId ? 'reply' : 'comment',
        post: postId,
        comment: comment._id,
        message: parentCommentId 
          ? 'replied to your comment' 
          : 'commented on your post'
      });
    }

    res.status(201).json({
      success: true,
      comment
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error creating comment'
    });
  }
});

// Get comments for post
router.get('/post/:postId', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const comments = await Comment.find({
      post: req.params.postId,
      parentComment: null,
      isActive: true
    })
      .populate('author', 'fullName email avatar')
      .populate({
        path: 'replies',
        populate: { path: 'author', select: 'fullName email avatar' }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Comment.countDocuments({
      post: req.params.postId,
      parentComment: null,
      isActive: true
    });

    res.status(200).json({
      success: true,
      comments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error fetching comments'
    });
  }
});

module.exports = router;