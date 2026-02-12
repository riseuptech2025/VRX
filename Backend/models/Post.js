const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true
  },
  publicId: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['image', 'video', 'gif', 'link'],
    default: 'image'
  },
  width: Number,
  height: Number,
  thumbnail: String,
  metadata: {
    type: Map,
    of: String
  }
}, { _id: false });

const pollOptionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    maxLength: 200
  },
  image: mediaSchema,
  votes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    votedAt: {
      type: Date,
      default: Date.now
    }
  }]
});

const linkPreviewSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true
  },
  title: String,
  description: String,
  image: String,
  favicon: String,
  siteName: String
}, { _id: false });

const postSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['text', 'poll', 'media', 'link'],
    default: 'text'
  },
  content: {
    type: String,
    maxLength: 5000
  },
  media: [mediaSchema],
  linkPreview: linkPreviewSchema,
  pollOptions: [pollOptionSchema],
  likes: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    likedAt: {
      type: Date,
      default: Date.now
    }
  }],
  likeCount: {
    type: Number,
    default: 0
  },
  commentCount: {
    type: Number,
    default: 0
  },
  shareCount: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  tags: [String],
  mentions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, {
  timestamps: true
});

// Indexes for performance
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ 'media.url': 1 });
postSchema.index({ tags: 1 });
postSchema.index({ content: 'text' });

module.exports = mongoose.model('Post', postSchema);