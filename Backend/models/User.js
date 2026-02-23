const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: [true, 'Full name is required'], trim: true },
  email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true },
  contactNumber: { type: String, required: [true, 'Contact number is required'], trim: true },
  dateOfBirth: { type: Date, required: [true, 'Date of birth is required'] },
  password: { type: String, required: [true, 'Password is required'], minlength: 6, select: false },
  isEmailVerified: { type: Boolean, default: false },
  avatar: { type: String, default: null },
  bio: { type: String, maxLength: 500, default: '' },
  
  // NEW: Follow system fields
  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  followerCount: {
    type: Number,
    default: 0
  },
  followingCount: {
    type: Number,
    default: 0
  },
  
  notificationSettings: {
    emailNotifications: { type: Boolean, default: true },
    likeNotifications: { type: Boolean, default: true },
    commentNotifications: { type: Boolean, default: true },
    voteNotifications: { type: Boolean, default: true },
    // NEW: Follow notification setting
    followNotifications: { type: Boolean, default: true }
  },
  privacySettings: {
    showEmail: { type: Boolean, default: false },
    showContact: { type: Boolean, default: false },
    // NEW: Privacy settings for follow
    privateAccount: { type: Boolean, default: false }
  }
}, { timestamps: true });

// 🔹 Pre-save hook to hash password
userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  if (this.password.startsWith('$2a$') || this.password.startsWith('$2b$')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// 🔹 Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);