const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const TempUser = require('../models/TempUser');
const Notification = require('../models/Notification');
const { sendOTPEmail, sendWelcomeEmail, sendResetPasswordEmail } = require('../services/emailService');
const generateOTP = require('../utils/generateOTP');
const { protect, addTokenToBlacklist } = require('../middleware/auth');
const { authRateLimit } = require('../middleware/rateLimit');

router.use(authRateLimit);

// @route   POST /api/auth/register
// @desc    Register user & send OTP
// @access  Public
router.post('/register', [
  body('fullName').notEmpty().withMessage('Full name is required').trim(),
  body('email').isEmail().withMessage('Please enter a valid email').normalizeEmail(),
  body('contactNumber').notEmpty().withMessage('Contact number is required'),
  body('dateOfBirth')
    .custom((value) => {
      if (!value) return false;
      const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
      if (dateOnly.test(value)) return true;
      const d = new Date(value);
      return !isNaN(d.getTime());
    })
    .withMessage('Valid date of birth is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Passwords do not match');
    }
    return true;
  })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errArray = errors.array();
      return res.status(400).json({
        success: false,
        message: errArray[0]?.msg || 'Validation failed',
        errors: errArray
      });
    }

    const { fullName, email, contactNumber, dateOfBirth, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Generate OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    // Delete any existing temp user with this email
    await TempUser.deleteOne({ email });

    // Save to temp user
    await TempUser.create({
      fullName,
      email,
      contactNumber,
      dateOfBirth,
      password: hashedPassword,
      otp,
      otpExpiry
    });

    console.log(`✅ Temp user created for: ${email}`);
    console.log(`🔐 OTP: ${otp}`);

    // Send OTP email
    try {
      await sendOTPEmail(email, otp);
    } catch (emailError) {
      console.error('❌ Email sending failed:', emailError.message);
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent to your email',
      email: email
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during registration'
    });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Verify OTP and create user
// @access  Public
router.post('/verify-otp', [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('otp').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Valid 6-digit OTP is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errArray = errors.array();
      return res.status(400).json({
        success: false,
        message: errArray[0]?.msg || 'Validation failed',
        errors: errArray
      });
    }

    const { email, otp } = req.body;
    console.log(`🔐 Verifying OTP for: ${email}, OTP: ${otp}`);

    // Find temp user
    const tempUser = await TempUser.findOne({ email });

    if (!tempUser) {
      return res.status(400).json({
        success: false,
        message: 'No registration found. Please register again.'
      });
    }

    // Check if OTP expired
    if (tempUser.otpExpiry < new Date()) {
      await TempUser.deleteOne({ email });
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please register again.'
      });
    }

    // Verify OTP
    if (tempUser.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please try again.'
      });
    }

    console.log('✅ OTP verified successfully');

    // Check if user already exists
    let user = await User.findOne({ email });
    
    if (!user) {
      console.log('📝 Creating new user...');
      
      // CRITICAL FIX: Create user with new keyword and save separately
      user = new User({
        fullName: tempUser.fullName,
        email: tempUser.email,
        contactNumber: tempUser.contactNumber,
        dateOfBirth: tempUser.dateOfBirth,
        password: tempUser.password,
        isEmailVerified: true,
        privacySettings: {
        privateAccount: false // default to public
  }
      });

      // Save user - this triggers pre-save middleware
      await user.save();
      console.log('✅ User created successfully:', user._id);
    }

    // Delete temp user
    await TempUser.deleteOne({ email });

    // Create welcome notification
    try {
      await Notification.create({
        recipient: user._id,
        type: 'welcome',
        message: `Welcome to Social Platform, ${user.fullName}! Your account has been successfully created.`
      });
    } catch (notifError) {
      console.error('❌ Notification creation failed:', notifError.message);
    }

    // Send welcome email (background)
    sendWelcomeEmail(user.email, user.fullName).catch(err => {
      console.error('❌ Welcome email failed:', err.message);
    });

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email,
        fullName: user.fullName 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    // Return user without password
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      token,
      user: userResponse
    });

  } catch (error) {
    console.error('❌ OTP verification error:', error);
    console.error('❌ Error stack:', error.stack);
    
    res.status(500).json({
      success: false,
      message: 'Error verifying OTP. Please try again.'
    });
  }
});

// @route   POST /api/auth/resend-otp
// @desc    Resend OTP
// @access  Public
router.post('/resend-otp', [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errArray = errors.array();
      return res.status(400).json({
        success: false,
        message: errArray[0]?.msg || 'Validation failed',
        errors: errArray
      });
    }

    const { email } = req.body;

    const tempUser = await TempUser.findOne({ email });

    if (!tempUser) {
      return res.status(400).json({
        success: false,
        message: 'No registration found. Please register again.'
      });
    }

    // Generate new OTP
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    tempUser.otp = otp;
    tempUser.otpExpiry = otpExpiry;
    await tempUser.save();

    // Send OTP email
    try {
      await sendOTPEmail(email, otp);
    } catch (emailError) {
      console.error('Email sending failed:', emailError);
    }

    res.status(200).json({
      success: true,
      message: 'OTP resent successfully'
    });
  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      success: false,
      message: 'Error resending OTP'
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').isEmail().withMessage('Please enter a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errArray = errors.array();
      return res.status(400).json({
        success: false,
        message: errArray[0]?.msg || 'Validation failed',
        errors: errArray
      });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    if (!user.isEmailVerified) {
      return res.status(401).json({
        success: false,
        message: 'Please verify your email first'
      });
    }

    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const token = jwt.sign(
      { 
        id: user._id, 
        email: user.email,
        fullName: user.fullName 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(200).json({
      success: true,
      token,
      user: userResponse
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during login'
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      user
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user'
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Request password reset email
// @access  Public
router.post('/forgot-password', [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errArray = errors.array();
      return res.status(400).json({
        success: false,
        message: errArray[0]?.msg || 'Validation failed',
        errors: errArray
      });
    }
    const user = await User.findOne({ email: req.body.email });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = token;
      user.resetPasswordExpire = new Date(Date.now() + 60 * 60 * 1000);
      await user.save({ validateBeforeSave: false });
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
      try {
        await sendResetPasswordEmail(user.email, resetUrl);
      } catch (emailErr) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });
        return res.status(500).json({ success: false, message: 'Email could not be sent' });
      }
    }
    res.status(200).json({
      success: true,
      message: 'If an account exists with that email, you will receive password reset instructions.'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ success: false, message: 'Error processing request' });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Reset password with token
// @access  Public
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.newPassword) throw new Error('Passwords do not match');
    return true;
  })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const errArray = errors.array();
      return res.status(400).json({
        success: false,
        message: errArray[0]?.msg || 'Validation failed',
        errors: errArray
      });
    }
    const user = await User.findOne({
      resetPasswordToken: req.body.token,
      resetPasswordExpire: { $gt: new Date() }
    });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid or expired reset token' });
    }
    user.password = req.body.newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    res.status(200).json({ success: true, message: 'Password reset successful' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ success: false, message: 'Error resetting password' });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout and invalidate token
// @access  Private
router.post('/logout', protect, (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer') ? authHeader.split(' ')[1] : null;
  addTokenToBlacklist(token);
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;