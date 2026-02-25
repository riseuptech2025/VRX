const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const FollowRequest = require('../models/FollowRequest');
const Notification = require('../models/Notification');

// @route   POST /api/follow/:userId
// @desc    Follow/unfollow a user (toggle)
// @access  Private
router.post('/:userId', protect, async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    
    // Prevent self-follow
    if (targetUserId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot follow yourself'
      });
    }

    // Find target user
    const targetUser = await User.findById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const currentUser = await User.findById(req.user.id);
    
    // Check if already following
    const isFollowing = currentUser.following.includes(targetUserId);

    if (isFollowing) {
      // UNFOLLOW: Remove from both arrays
      currentUser.following = currentUser.following.filter(
        id => id.toString() !== targetUserId
      );
      targetUser.followers = targetUser.followers.filter(
        id => id.toString() !== req.user.id
      );
      
      // Update counts
      currentUser.followingCount = currentUser.following.length;
      targetUser.followerCount = targetUser.followers.length;
      
      await Promise.all([currentUser.save(), targetUser.save()]);
      
      // Delete any pending follow request
      await FollowRequest.deleteOne({
        requester: req.user.id,
        recipient: targetUserId
      });

      return res.status(200).json({
        success: true,
        message: 'Unfollowed successfully',
        isFollowing: false,
        followingCount: currentUser.followingCount,
        followerCount: targetUser.followerCount
      });
    } else {
      // FOLLOW: Check if account is private
      if (targetUser.privacySettings?.privateAccount) {
        // Check if request already exists
        const existingRequest = await FollowRequest.findOne({
          requester: req.user.id,
          recipient: targetUserId
        });

        if (existingRequest) {
          return res.status(400).json({
            success: false,
            message: 'Follow request already sent'
          });
        }

        // Create follow request
        await FollowRequest.create({
          requester: req.user.id,
          recipient: targetUserId,
          status: 'pending'
        });

        // Create notification
        await Notification.create({
          recipient: targetUserId,
          sender: req.user.id,
          type: 'follow_request',
          message: 'wants to follow you'
        });

        return res.status(200).json({
          success: true,
          message: 'Follow request sent',
          requestPending: true
        });
      } else {
        // Public account - follow immediately
        currentUser.following.push(targetUserId);
        targetUser.followers.push(req.user.id);
        
        // Update counts
        currentUser.followingCount = currentUser.following.length;
        targetUser.followerCount = targetUser.followers.length;
        
        await Promise.all([currentUser.save(), targetUser.save()]);

        // Create notification
        await Notification.create({
          recipient: targetUserId,
          sender: req.user.id,
          type: 'follow',
          message: 'started following you'
        });

        return res.status(200).json({
          success: true,
          message: 'Followed successfully',
          isFollowing: true,
          followingCount: currentUser.followingCount,
          followerCount: targetUser.followerCount
        });
      }
    }
  } catch (error) {
    console.error('Follow error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing follow request'
    });
  }
});

// @route   GET /api/follow/requests
// @desc    Get pending follow requests for current user
// @access  Private
router.get('/requests', protect, async (req, res) => {
  try {
    // Make sure user exists
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const requests = await FollowRequest.find({
      recipient: req.user.id,
      status: 'pending'
    })
      .populate('requester', 'fullName email avatar bio')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      requests
    });
  } catch (error) {
    console.error('Error fetching follow requests:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching follow requests'
    });
  }
});

// @route   PUT /api/follow/requests/:requestId
// @desc    Accept/reject follow request
// @access  Private
router.put('/requests/:requestId', protect, async (req, res) => {
  try {
    const { status } = req.body; // 'accepted' or 'rejected'
    
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be accepted or rejected'
      });
    }

    const request = await FollowRequest.findById(req.params.requestId)
      .populate('requester');

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    if (request.recipient.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized'
      });
    }

    if (status === 'accepted') {
      // Add to followers/following
      const [currentUser, requester] = await Promise.all([
        User.findById(req.user.id),
        User.findById(request.requester._id)
      ]);

      currentUser.followers.push(requester._id);
      requester.following.push(currentUser._id);
      
      currentUser.followerCount = currentUser.followers.length;
      requester.followingCount = requester.following.length;

      await Promise.all([currentUser.save(), requester.save()]);

      // Create notification for requester
      await Notification.create({
        recipient: requester._id,
        sender: currentUser._id,
        type: 'follow_request_accepted',
        message: 'accepted your follow request'
      });
    }

    // Update request status
    request.status = status;
    await request.save();

    res.status(200).json({
      success: true,
      message: `Follow request ${status}`,
      request
    });
  } catch (error) {
    console.error('Error updating follow request:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating follow request'
    });
  }
});

// @route   GET /api/follow/:userId/status
// @desc    Get follow status between current user and target user
// @access  Private
router.get('/:userId/status', protect, async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    
    if (targetUserId === req.user.id) {
      return res.status(200).json({
        success: true,
        isSelf: true
      });
    }

    const currentUser = await User.findById(req.user.id);
    const targetUser = await User.findById(targetUserId);

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'Current user not found'
      });
    }

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Target user not found'
      });
    }

    // Safely check arrays
    const isFollowing = currentUser.following ? currentUser.following.includes(targetUserId) : false;
    const isFollower = currentUser.followers ? currentUser.followers.includes(targetUserId) : false;
    
    // Check for pending request
    let pendingRequest = null;
    let incomingRequest = null;
    
    try {
      pendingRequest = await FollowRequest.findOne({
        requester: req.user.id,
        recipient: targetUserId,
        status: 'pending'
      });

      incomingRequest = await FollowRequest.findOne({
        requester: targetUserId,
        recipient: req.user.id,
        status: 'pending'
      });
    } catch (err) {
      console.log('FollowRequest model check failed:', err.message);
    }

    res.status(200).json({
      success: true,
      isFollowing,
      isFollower,
      requestSent: !!pendingRequest,
      requestPending: !!incomingRequest,
      requestId: incomingRequest?._id,
      isPrivate: targetUser.privacySettings?.privateAccount || false,
      followingCount: targetUser.followingCount || 0,
      followerCount: targetUser.followerCount || 0
    });
  } catch (error) {
    console.error('Error fetching follow status:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching follow status'
    });
  }
});

// @route   GET /api/follow/:userId/followers
// @desc    Get followers list of a user
// @access  Private
router.get('/:userId/followers', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const user = await User.findById(req.params.userId)
      .populate({
        path: 'followers',
        select: 'fullName email avatar bio followerCount followingCount',
        options: {
          skip,
          limit,
          sort: { fullName: 1 }
        }
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const total = user.followers.length;

    // Add follow status for each follower
    const currentUser = await User.findById(req.user.id);
    const followersWithStatus = user.followers.map(follower => ({
      ...follower.toObject(),
      isFollowingBack: currentUser.followers.includes(follower._id),
      isFollowedByMe: currentUser.following.includes(follower._id)
    }));

    res.status(200).json({
      success: true,
      followers: followersWithStatus,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching followers:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching followers'
    });
  }
});

// @route   GET /api/follow/:userId/following
// @desc    Get following list of a user
// @access  Private
router.get('/:userId/following', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const user = await User.findById(req.params.userId)
      .populate({
        path: 'following',
        select: 'fullName email avatar bio followerCount followingCount',
        options: {
          skip,
          limit,
          sort: { fullName: 1 }
        }
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const total = user.following.length;

    // Add follow status for each following
    const currentUser = await User.findById(req.user.id);
    const followingWithStatus = user.following.map(following => ({
      ...following.toObject(),
      isFollowingMe: currentUser.followers.includes(following._id),
      isFollowedByMe: currentUser.following.includes(following._id)
    }));

    res.status(200).json({
      success: true,
      following: followingWithStatus,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching following:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching following'
    });
  }
});

// @route   GET /api/follow/suggestions
// @desc    Get friend suggestions (users to follow)
// @access  Private
router.get('/suggestions', protect, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    
    const currentUser = await User.findById(req.user.id);
    
    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Safely get following array
    const following = currentUser.following || [];
    
    // Find users that current user is not following and not self
    const suggestions = await User.find({
      _id: { 
        $ne: req.user.id,
        $nin: following 
      },
      isEmailVerified: true
    })
      .select('fullName email avatar bio followerCount followingCount')
      .limit(limit)
      .sort({ followerCount: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      suggestions
    });
  } catch (error) {
    console.error('Error fetching suggestions:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching suggestions'
    });
  }
});

module.exports = router;