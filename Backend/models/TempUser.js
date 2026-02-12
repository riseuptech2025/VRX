const mongoose = require('mongoose');

const tempUserSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  contactNumber: {
    type: String,
    required: [true, 'Contact number is required'],
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required']
  },
  password: {
    type: String,
    required: [true, 'Password is required']
  },
  otp: {
    type: String,
    required: [true, 'OTP is required']
  },
  otpExpiry: {
    type: Date,
    required: [true, 'OTP expiry is required']
  }
}, {
  timestamps: true
});

// Create TTL index for automatic deletion after 10 minutes
tempUserSchema.index({ createdAt: 1 }, { expireAfterSeconds: 600 });

module.exports = mongoose.model('TempUser', tempUserSchema);