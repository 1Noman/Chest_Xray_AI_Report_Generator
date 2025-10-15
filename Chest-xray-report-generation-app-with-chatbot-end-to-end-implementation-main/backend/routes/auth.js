const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
// const { db } = require('../config/database');
const { db } = require('../config/simple_file_db'); // Temporary file-based DB for testing
const { generateToken, authenticateToken } = require('../middleware/auth');
const logger = require('../utils/logger');
const { generateVerificationToken, sendVerificationEmail } = require('../utils/emailService');

const router = express.Router();

// Generate unique patient ID
function generatePatientId() {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `P${timestamp}${random}`;
}

// Validation rules
const signupValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['medical_technician', 'doctor', 'patient']).withMessage('Valid role is required'),
  body('first_name').trim().isLength({ min: 1 }).withMessage('First name is required'),
  body('last_name').trim().isLength({ min: 1 }).withMessage('Last name is required'),
  body('phone').optional().isMobilePhone().withMessage('Valid phone number required')
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

// Signup endpoint
router.post('/signup', signupValidation, async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { email, password, role, first_name, last_name, phone, date_of_birth, gender, address, emergency_contact } = req.body;

    // Check if user already exists
    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const userId = uuidv4();
    const userData = {
      id: userId,
      email,
      password: hashedPassword,
      role,
      first_name,
      last_name,
      phone: phone || null
    };

    await db.createUser(userData);

    // If user is a patient, create patient profile
    if (role === 'patient') {
      const patientId = generatePatientId();
      const patientData = {
        id: uuidv4(),
        user_id: userId,
        patient_id: patientId,
        date_of_birth: date_of_birth || null,
        gender: gender || null,
        address: address || null,
        emergency_contact: emergency_contact || null,
        medical_history: null
      };

      await db.createPatient(patientData);
    }

    // Generate verification token and set expiry (24 hours from now)
    const verificationToken = generateVerificationToken();
    const verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await db.updateUserVerificationToken(userId, verificationToken, verificationTokenExpiry);
    
    // Send verification email
    await sendVerificationEmail(email, verificationToken, userId);

    // Get user data
    const user = await db.getUserById(userId);
    const token = generateToken(user);
    
    // Get patient info if applicable
    let patientInfo = null;
    if (role === 'patient') {
      patientInfo = await db.getPatientByUserId(userId);
    }

    logger.info(`New user registered: ${email} (${role}). Verification email sent.`);

    res.status(201).json({
      message: 'User registered successfully. Please check your email to verify your account.',
      user: {
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
      }
    });

  } catch (error) {
    logger.error('Signup error:', error.message);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Email verification endpoint
router.get('/verify-email', async (req, res) => {
  try {
    const { token, userId } = req.query;
    
    if (!token || !userId) {
      return res.status(400).json({ error: 'Verification token and user ID are required' });
    }
    
    // Get user by verification token
    const user = await db.getUserByVerificationToken(token);
    
    if (!user) {
      return res.status(400).json({ error: 'Invalid verification token' });
    }
    
    if (user.id !== userId) {
      return res.status(400).json({ error: 'User ID does not match token' });
    }
    
    // Check if token is expired
    const tokenExpiry = new Date(user.verification_token_expiry);
    if (tokenExpiry < new Date()) {
      return res.status(400).json({ error: 'Verification token has expired' });
    }
    
    // Verify user
    await db.verifyUser(userId);
    
    logger.info(`User verified: ${user.email}`);
    
    return res.status(200).json({ message: 'Email verified successfully. You can now log in.' });
  } catch (error) {
    logger.error('Email verification error:', error);
    return res.status(500).json({ error: 'Server error during email verification' });
  }
});

// Login endpoint
router.post('/login', loginValidation, async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { email, password } = req.body;

    // Get user by email
    const user = await db.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Check if user is verified
    if (user.is_verified === false) {
      return res.status(403).json({ 
        error: 'Email not verified', 
        message: 'Please verify your email before logging in.'
      });
    }

    // Generate token
    const token = generateToken(user);

    // Get patient info if applicable
    let patientInfo = null;
    if (user.role === 'patient') {
      patientInfo = await db.getPatientByUserId(user.id);
    }

    logger.info(`User logged in: ${email} (${user.role})`);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone
      },
      patient: patientInfo
    });

  } catch (error) {
    logger.error('Login error:', error.message);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = req.user;
    
    // Get patient info if applicable
    let patientInfo = null;
    if (user.role === 'patient') {
      patientInfo = await db.getPatientByUserId(user.id);
    }

    res.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name,
        phone: user.phone
      },
      patient: patientInfo
    });

  } catch (error) {
    logger.error('Profile fetch error:', error.message);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Logout endpoint (client-side token removal)
router.post('/logout', authenticateToken, (req, res) => {
  // In a stateless JWT system, logout is handled client-side by removing the token
  // For enhanced security, you could implement a token blacklist here
  logger.info(`User logged out: ${req.user.email}`);
  res.json({ message: 'Logout successful' });
});

// Forgot password endpoint
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if user exists
    const user = await db.getUserByEmail(email);
    
    // For security reasons, don't reveal if the email exists or not
    if (user) {
      // Generate a reset token
      const resetToken = uuidv4();
      const expiresAt = new Date(Date.now() + 3600000); // Token expires in 1 hour
      
      // Save the reset token to the user record
      await db.updateUserResetToken(user.id, resetToken, expiresAt);
      
      // In a production environment, send an email with the reset link
      // For this demo, we'll log it to the console
      const resetLink = `http://localhost:3000/reset-password?token=${resetToken}`;
      console.log(`Password reset token for ${email}: ${resetToken}`);
      console.log(`Reset link: ${resetLink}`);
      
      logger.info(`Password reset requested for: ${email}`);
    }
    
    // Always return a success message even if the email doesn't exist
    // This prevents user enumeration attacks
    res.json({ message: 'If the email exists, a password reset link has been sent.' });
    
  } catch (error) {
    logger.error('Forgot password error:', error.message);
    res.status(500).json({ error: 'Failed to process password reset request' });
  }
});

// Reset password endpoint
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }
    
    // Validate password strength
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    
    // Find user by reset token
    const user = await db.getUserByResetToken(token);
    
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }
    
    // Check if token is expired
    if (new Date(user.reset_token_expires) < new Date()) {
      return res.status(400).json({ error: 'Token has expired' });
    }
    
    // Hash the new password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
    
    // Update the user's password and clear the reset token
    await db.updateUserPassword(user.id, hashedPassword);
    await db.clearUserResetToken(user.id);
    
    logger.info(`Password reset successful for: ${user.email}`);
    res.json({ message: 'Password has been reset successfully' });
    
  } catch (error) {
    logger.error('Reset password error:', error.message);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Get patient by patient ID (for technicians and doctors)
router.get('/patient/:patientId', authenticateToken, async (req, res) => {
  try {
    const { patientId } = req.params;
    const userRole = req.user.role;

    // Only technicians and doctors can search for patients
    if (!['medical_technician', 'doctor'].includes(userRole)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const patient = await db.getPatientByPatientId(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json({ patient });

  } catch (error) {
    logger.error('Patient search error:', error.message);
    res.status(500).json({ error: 'Failed to search patient' });
  }
});

module.exports = router;