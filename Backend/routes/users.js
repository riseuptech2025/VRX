const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const Post = require('../models/Post');

// Get user profile
router.get('/:userId', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId)
      .select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get user's posts
    const posts = await Post.find({ 
      author: user._id,
      isActive: true 
    })
      .sort({ createdAt: -1 })
      .limit(10);

    // Get user's vote activity
    const votesParticipated = await Post.find({
      'pollOptions.votes.user': user._id
    }).countDocuments();

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.privacySettings.showEmail ? user.email : undefined,
        contactNumber: user.privacySettings.showContact ? user.contactNumber : undefined,
        bio: user.bio,
        avatar: user.avatar,
        createdAt: user.createdAt,
        posts: posts,
        postCount: posts.length,
        votesParticipated
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user profile'
    });
  }
});

// Update profile
router.patch('/profile', protect, [
  body('fullName').optional().trim().notEmpty(),
  body('bio').optional().trim().isLength({ max: 500 }),
  body('avatar').optional().isURL()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const updates = {};
    const allowedUpdates = ['fullName', 'bio', 'avatar'];
    
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    updates.updatedAt = Date.now();

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error updating profile'
    });
  }
});

// Update privacy settings
router.patch('/privacy', protect, async (req, res) => {
  try {
    const { showEmail, showContact } = req.body;

    const user = await User.findById(req.user.id);
    
    user.privacySettings = {
      showEmail: showEmail ?? user.privacySettings.showEmail,
      showContact: showContact ?? user.privacySettings.showContact
    };

    await user.save();

    res.status(200).json({
      success: true,
      settings: user.privacySettings
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: 'Error updating privacy settings'
    });
  }
});

module.exports = router;