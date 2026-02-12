const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const Post = require('../models/Post');
const Notification = require('../models/Notification');

// @route   POST /api/votes/poll/:postId
// @desc    Vote on a poll
// @access  Private
router.post('/poll/:postId', [
  protect,
  body('optionIndex').isInt({ min: 0 }).withMessage('Valid option index is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false, 
        errors: errors.array() 
      });
    }

    const { postId } = req.params;
    const { optionIndex } = req.body;

    // Find the post
    const post = await Post.findById(postId);
    
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check if it's a poll
    if (post.type !== 'poll') {
      return res.status(400).json({
        success: false,
        message: 'This post is not a poll'
      });
    }

    // Check if option index is valid
    if (optionIndex >= post.pollOptions.length) {
      return res.status(400).json({
        success: false,
        message: 'Invalid poll option'
      });
    }

    // Check if user already voted
    let hasVoted = false;
    let previousVoteIndex = -1;
    
    post.pollOptions.forEach((option, idx) => {
      const voteIndex = option.votes.findIndex(
        vote => vote.user.toString() === req.user.id
      );
      if (voteIndex !== -1) {
        hasVoted = true;
        previousVoteIndex = idx;
      }
    });

    // If user already voted, remove their previous vote
    if (hasVoted && previousVoteIndex !== -1) {
      post.pollOptions[previousVoteIndex].votes = 
        post.pollOptions[previousVoteIndex].votes.filter(
          vote => vote.user.toString() !== req.user.id
        );
    }

    // Add new vote
    post.pollOptions[optionIndex].votes.push({ 
      user: req.user.id,
      votedAt: new Date()
    });

    await post.save();

    // Calculate results
    const totalVotes = post.pollOptions.reduce(
      (sum, option) => sum + option.votes.length, 
      0
    );
    
    const results = post.pollOptions.map(option => ({
      text: option.text,
      votes: option.votes.length,
      percentage: totalVotes > 0 
        ? Number(((option.votes.length / totalVotes) * 100).toFixed(1)) 
        : 0
    }));

    // Create notification for post author (if not voting on own post)
    if (post.author.toString() !== req.user.id && !hasVoted) {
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
      totalVotes,
      hasVoted: true,
      votedOption: optionIndex
    });

  } catch (error) {
    console.error('Vote error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing vote'
    });
  }
});

// @route   GET /api/votes/poll/:postId/results
// @desc    Get poll results
// @access  Private
router.get('/poll/:postId/results', protect, async (req, res) => {
  try {
    const { postId } = req.params;
    
    const post = await Post.findById(postId);
    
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

    // Check if current user has voted
    let userVoted = false;
    let userVotedOption = -1;
    
    post.pollOptions.forEach((option, idx) => {
      if (option.votes.some(vote => vote.user.toString() === req.user.id)) {
        userVoted = true;
        userVotedOption = idx;
      }
    });

    // Calculate results
    const totalVotes = post.pollOptions.reduce(
      (sum, option) => sum + option.votes.length, 
      0
    );
    
    const results = post.pollOptions.map(option => ({
      text: option.text,
      votes: option.votes.length,
      percentage: totalVotes > 0 
        ? Number(((option.votes.length / totalVotes) * 100).toFixed(1)) 
        : 0
    }));

    res.status(200).json({
      success: true,
      results,
      totalVotes,
      userVoted,
      userVotedOption: userVoted ? userVotedOption : -1
    });

  } catch (error) {
    console.error('Get poll results error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching poll results'
    });
  }
});

// @route   DELETE /api/votes/poll/:postId
// @desc    Remove vote from poll
// @access  Private
router.delete('/poll/:postId', protect, async (req, res) => {
  try {
    const { postId } = req.params;
    
    const post = await Post.findById(postId);
    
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

    // Find and remove user's vote
    let voteRemoved = false;
    
    post.pollOptions.forEach(option => {
      const initialLength = option.votes.length;
      option.votes = option.votes.filter(
        vote => vote.user.toString() !== req.user.id
      );
      if (option.votes.length < initialLength) {
        voteRemoved = true;
      }
    });

    if (!voteRemoved) {
      return res.status(400).json({
        success: false,
        message: 'You have not voted on this poll'
      });
    }

    await post.save();

    // Calculate updated results
    const totalVotes = post.pollOptions.reduce(
      (sum, option) => sum + option.votes.length, 
      0
    );
    
    const results = post.pollOptions.map(option => ({
      text: option.text,
      votes: option.votes.length,
      percentage: totalVotes > 0 
        ? Number(((option.votes.length / totalVotes) * 100).toFixed(1)) 
        : 0
    }));

    res.status(200).json({
      success: true,
      message: 'Vote removed successfully',
      results,
      totalVotes,
      hasVoted: false
    });

  } catch (error) {
    console.error('Remove vote error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing vote'
    });
  }
});

// @route   GET /api/votes/user/:userId
// @desc    Get all polls a user has voted on
// @access  Private
router.get('/user/:userId', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Find all polls where this user has voted
    const posts = await Post.find({
      type: 'poll',
      'pollOptions.votes.user': userId,
      isActive: true
    })
      .populate('author', 'fullName email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments({
      type: 'poll',
      'pollOptions.votes.user': userId,
      isActive: true
    });

    // For each post, find which option the user voted for
    const postsWithUserVote = posts.map(post => {
      const postObj = post.toObject();
      
      let userVotedOption = -1;
      post.pollOptions.forEach((option, idx) => {
        if (option.votes.some(vote => vote.user.toString() === userId)) {
          userVotedOption = idx;
        }
      });

      // Calculate results for each post
      const totalVotes = post.pollOptions.reduce(
        (sum, option) => sum + option.votes.length, 
        0
      );
      
      postObj.pollResults = post.pollOptions.map(option => ({
        text: option.text,
        votes: option.votes.length,
        percentage: totalVotes > 0 
          ? Number(((option.votes.length / totalVotes) * 100).toFixed(1)) 
          : 0
      }));
      
      postObj.totalVotes = totalVotes;
      postObj.userVotedOption = userVotedOption;
      
      return postObj;
    });

    res.status(200).json({
      success: true,
      posts: postsWithUserVote,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get user votes error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user votes'
    });
  }
});

module.exports = router;