const express = require('express');
const passport = require('passport');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { sendEmailVerification, sendPasswordReset, sendWelcomeEmail, sendLoginOTP } = require('../utils/emailService');
const { authenticateToken, requireEmailVerification, checkAccountLock } = require('../middleware/auth');
const router = express.Router();

// OTP-based authentication routes
// Send OTP to email
router.post('/send-otp', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Please provide a valid email address'
      });
    }

    const { email } = req.body;
    
    // Find or create user
    let user = await User.findOne({ email });
    
    if (!user) {
      // Create new user with minimal info
      user = new User({
        email,
        name: email.split('@')[0], // Use email prefix as name
        isEmailVerified: true, // Auto-verify for OTP users
        password: Math.random().toString(36).slice(-8) // Random password (not used)
      });
    }
    
    // Generate OTP
    const otp = user.generateLoginOTP();
    await user.save();
    
    // Send OTP email
    const emailResult = await sendLoginOTP(email, otp);
    
    if (!emailResult.success) {
      console.error('Failed to send OTP email:', emailResult.error);
      return res.status(500).json({ 
        success: false,
        error: 'Failed to send verification code. Please try again.'
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Verification code sent to your email'
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to send verification code. Please try again.' 
    });
  }
});

// Verify OTP and login
router.post('/verify-otp', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('otp')
    .isLength({ min: 6, max: 6 })
    .withMessage('OTP must be 6 digits')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid email or OTP format'
      });
    }

    const { email, otp } = req.body;
    
    // Find user
    const user = await User.findOne({ 
      email,
      loginOTP: otp,
      loginOTPExpires: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid or expired verification code'
      });
    }
    
    // Clear OTP
    user.loginOTP = undefined;
    user.loginOTPExpires = undefined;
    user.lastLogin = new Date();
    await user.save();
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET || 'your_jwt_secret_key_here',
      { expiresIn: '7d' }
    );
    
    res.json({ 
      success: true, 
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Login failed. Please try again.' 
    });
  }
});

// Alias routes for email verification code login (same as OTP)
router.post('/send-verification-code', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Please provide a valid email address'
      });
    }

    const { email } = req.body;
    
    // Find or create user
    let user = await User.findOne({ email });
    
    if (!user) {
      // Create new user with minimal info
      user = new User({
        email,
        name: email.split('@')[0], // Use email prefix as name
        isEmailVerified: true, // Auto-verify for email code users
        password: Math.random().toString(36).slice(-8) // Random password (not used)
      });
    }
    
    // Generate OTP (verification code)
    const otp = user.generateLoginOTP();
    await user.save();
    
    // Send OTP email
    const emailResult = await sendLoginOTP(email, otp);
    
    if (!emailResult.success) {
      console.error('Failed to send verification code email:', emailResult.error);
      return res.status(500).json({ 
        success: false,
        error: 'Failed to send verification code. Please try again.'
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Verification code sent to your email'
    });
  } catch (error) {
    console.error('Send verification code error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to send verification code. Please try again.' 
    });
  }
});

router.post('/login-with-code', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('code')
    .isLength({ min: 6, max: 6 })
    .withMessage('Verification code must be 6 digits')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid email or verification code format'
      });
    }

    const { email, code } = req.body;
    
    // Find user
    const user = await User.findOne({ 
      email,
      loginOTP: code,
      loginOTPExpires: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid or expired verification code'
      });
    }
    
    // Clear OTP
    user.loginOTP = undefined;
    user.loginOTPExpires = undefined;
    user.lastLogin = new Date();
    await user.save();
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET || 'your_jwt_secret_key_here',
      { expiresIn: '7d' }
    );
    
    res.json({ 
      success: true, 
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Login with code error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Login failed. Please try again.' 
    });
  }
});

// Google OAuth routes
router.get('/google', (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).json({ error: 'Google OAuth not configured' });
  }
  
  // Store the return URL and popup flag in session for later use
  if (req.query.returnUrl) {
    req.session.returnUrl = req.query.returnUrl;
  }
  if (req.query.popup) {
    req.session.isPopup = req.query.popup === 'true';
  }
  
  console.log('Google OAuth initiated:', { 
    returnUrl: req.query.returnUrl, 
    popup: req.query.popup,
    isPopup: req.session.isPopup 
  });
  
  passport.authenticate('google', {
    scope: ['profile', 'email']
  })(req, res);
});

router.get('/google/callback', (req, res) => {
  const isPopup = req.session.isPopup || req.query.popup === 'true';
  
  console.log('Google OAuth callback:', { 
    isPopup, 
    sessionPopup: req.session.isPopup,
    queryPopup: req.query.popup,
    returnUrl: req.session.returnUrl 
  });
  
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    if (isPopup) {
      return res.send(`
        <html>
          <body>
            <script>
              console.log('Sending error message to parent');
              window.opener.postMessage({
                type: 'GOOGLE_AUTH_ERROR',
                error: 'Google OAuth not configured'
              }, '*');
              window.close();
            </script>
          </body>
        </html>
      `);
    }
    return res.redirect(`${process.env.FRONTEND_URL}/?error=google_oauth_not_configured`);
  }
  
  passport.authenticate('google', { 
    failureRedirect: isPopup ? undefined : `${process.env.FRONTEND_URL}/?error=google_auth_failed`
  })(req, res, (err) => {
    // Handle authentication failure for popup
    if (err && isPopup) {
      return res.send(`
        <html>
          <body>
            <script>
              console.log('Sending auth failure message to parent');
              window.opener.postMessage({
                type: 'GOOGLE_AUTH_ERROR',
                error: 'Authentication failed'
              }, '*');
              window.close();
            </script>
          </body>
        </html>
      `);
    }
    
    if (err) {
      return res.redirect(`${process.env.FRONTEND_URL}/?error=google_auth_failed`);
    }
    
    // Successful authentication
    const token = jwt.sign(
      { id: req.user._id, email: req.user.email },
      process.env.JWT_SECRET || 'your_jwt_secret_key_here',
      { expiresIn: '7d' }
    );
    
    // Get the return URL from session or default to home
    const returnUrl = req.session.returnUrl || '/';
    
    // Clean up session
    delete req.session.returnUrl;
    delete req.session.isPopup;
    
    console.log('Authentication successful:', { isPopup, returnUrl });
    
    if (isPopup) {
      // Send message to parent window and close popup
      res.send(`
        <html>
          <body>
            <script>
              console.log('Sending success message to parent');
              window.opener.postMessage({
                type: 'GOOGLE_AUTH_SUCCESS',
                token: '${token}',
                user: ${JSON.stringify({
                  id: req.user._id,
                  name: req.user.name,
                  email: req.user.email,
                  avatar: req.user.avatar,
                  isEmailVerified: req.user.isEmailVerified,
                  lastLogin: req.user.lastLogin
                })}
              }, '*');
              window.close();
            </script>
          </body>
        </html>
      `);
    } else {
      // Regular redirect for non-popup authentication
      res.redirect(`${process.env.FRONTEND_URL}${returnUrl}?auth=success&token=${token}`);
    }
  });
});

// Register route with validation
router.post('/register', [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, email, password } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ 
        success: false,
        error: 'User already exists with this email' 
      });
    }
    
    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Create new user
    const user = new User({
      name,
      email,
      password: hashedPassword,
      isEmailVerified: false
    });

    // Generate email verification token
    const verificationToken = user.generateEmailVerificationToken();
    
    await user.save();
    
    // Send verification email
    const emailResult = await sendEmailVerification(email, name, verificationToken);
    if (!emailResult.success) {
      console.error('Failed to send verification email:', emailResult.error);
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET || 'your_jwt_secret_key_here',
      { expiresIn: '7d' }
    );
    
    res.json({ 
      success: true, 
      message: 'Registration successful. Please check your email to verify your account.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified
      },
      emailSent: emailResult.success
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Registration failed. Please try again.' 
    });
  }
});

// Login route with validation and security
router.post('/login', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password } = req.body;
    
    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ 
        success: false,
        error: 'Invalid credentials' 
      });
    }

    // Check if account is locked
    if (user.isLocked) {
      return res.status(423).json({ 
        success: false,
        error: 'Account temporarily locked due to multiple failed login attempts. Please try again later.' 
      });
    }

    // Check if user has password (not Google OAuth only)
    if (!user.password) {
      return res.status(401).json({ 
        success: false,
        error: 'Please use Google login for this account' 
      });
    }
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      // Increment login attempts
      await user.incLoginAttempts();
      
      return res.status(401).json({ 
        success: false,
        error: 'Invalid credentials' 
      });
    }
    
    // Reset login attempts on successful login
    await user.resetLoginAttempts();
    
    // Update last login
    user.lastLogin = new Date();
    await user.save();
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET || 'your_jwt_secret_key_here',
      { expiresIn: '7d' }
    );
    
    res.json({ 
      success: true, 
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Login failed. Please try again.' 
    });
  }
});

// Forgot password route with validation
router.post('/forgot-password', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if user exists or not for security
      return res.json({ 
        success: true, 
        message: 'If an account with that email exists, a password reset link has been sent.' 
      });
    }

    // Check if user has password (not Google OAuth only)
    if (!user.password) {
      return res.json({ 
        success: true, 
        message: 'If an account with that email exists, a password reset link has been sent.' 
      });
    }
    
    // Generate password reset token
    const resetToken = user.generatePasswordResetToken();
    await user.save();
    
    // Send password reset email
    const emailResult = await sendPasswordReset(email, user.name, resetToken);
    if (!emailResult.success) {
      console.error('Failed to send password reset email:', emailResult.error);
    }
    
    res.json({ 
      success: true, 
      message: 'If an account with that email exists, a password reset link has been sent.',
      emailSent: emailResult.success
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to process password reset request' 
    });
  }
});

// Reset password route with validation
router.post('/reset-password', [
  body('token')
    .notEmpty()
    .withMessage('Reset token is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { token, password } = req.body;
    
    // Find user by reset token
    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid or expired reset token' 
      });
    }
    
    // Hash new password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Update user password and clear reset token
    user.password = hashedPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    
    await user.save();
    
    res.json({ 
      success: true, 
      message: 'Password reset successfully. You can now login with your new password.' 
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to reset password' 
    });
  }
});

// Email verification route
router.post('/verify-email', [
  body('token')
    .notEmpty()
    .withMessage('Verification token is required')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { token } = req.body;
    
    // Find user by verification token
    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid or expired verification token' 
      });
    }
    
    // Mark email as verified and clear token
    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    
    await user.save();
    
    // Send welcome email
    const emailResult = await sendWelcomeEmail(user.email, user.name);
    if (!emailResult.success) {
      console.error('Failed to send welcome email:', emailResult.error);
    }
    
    res.json({ 
      success: true, 
      message: 'Email verified successfully!',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified
      }
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to verify email' 
    });
  }
});

// Resend verification email
router.post('/resend-verification', [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ 
        success: false,
        error: 'User not found' 
      });
    }
    
    if (user.isEmailVerified) {
      return res.status(400).json({ 
        success: false,
        error: 'Email is already verified' 
      });
    }
    
    // Generate new verification token
    const verificationToken = user.generateEmailVerificationToken();
    await user.save();
    
    // Send verification email
    const emailResult = await sendEmailVerification(email, user.name, verificationToken);
    if (!emailResult.success) {
      console.error('Failed to send verification email:', emailResult.error);
    }
    
    res.json({ 
      success: true, 
      message: 'Verification email sent successfully.',
      emailSent: emailResult.success
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to resend verification email' 
    });
  }
});

// Get user profile with authentication
router.get('/profile', authenticateToken, (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      avatar: req.user.avatar,
      isEmailVerified: req.user.isEmailVerified,
      lastLogin: req.user.lastLogin,
      createdAt: req.user.createdAt
    }
  });
});

// Logout route
router.post('/logout', (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
