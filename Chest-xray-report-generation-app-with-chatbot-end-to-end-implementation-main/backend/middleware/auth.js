const jwt = require('jsonwebtoken');
// const { db } = require('../config/database');
const { db } = require('../config/simple_file_db'); // Temporary file-based DB for testing
const logger = require('../utils/logger');

// JWT Secret (should be in environment variables)
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Generate JWT token
function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

// Verify JWT token
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }

    // Get user from database to ensure they still exist and are active
    const user = await db.getUserById(decoded.id);
    if (!user) {
      return res.status(403).json({ error: 'User not found or inactive' });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error.message);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

// Role-based authorization middleware
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Access denied. Insufficient permissions.',
        requiredRoles: roles,
        userRole: req.user.role
      });
    }

    next();
  };
};

// Middleware to check if user is a patient and owns the resource
const authorizePatientAccess = async (req, res, next) => {
  try {
    if (req.user.role !== 'patient') {
      return next(); // Non-patients can proceed (will be handled by other auth)
    }

    const patient = await db.getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient profile not found' });
    }

    req.patient = patient;
    next();
  } catch (error) {
    logger.error('Patient authorization error:', error.message);
    res.status(500).json({ error: 'Authorization failed' });
  }
};

// Middleware to check payment status for patient access
const checkPaymentStatus = async (req, res, next) => {
  try {
    if (req.user.role !== 'patient') {
      return next(); // Non-patients can proceed
    }

    const reportId = req.params.reportId || req.params.id;
    if (!reportId) {
      return res.status(400).json({ error: 'Report ID required' });
    }

    // Get the medical report and check payment status
    const reports = await db.getMedicalReportsByPatientId(req.patient.id);
    const report = reports.find(r => r.id === reportId);

    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }

    if (report.payment_status !== 'paid') {
      return res.status(402).json({ 
        error: 'Payment required to access this report',
        paymentStatus: report.payment_status,
        amount: report.payment_amount
      });
    }

    req.report = report;
    next();
  } catch (error) {
    logger.error('Payment check error:', error.message);
    res.status(500).json({ error: 'Payment verification failed' });
  }
};

module.exports = {
  generateToken,
  verifyToken,
  authenticateToken,
  authorizeRoles,
  authorizePatientAccess,
  checkPaymentStatus
};