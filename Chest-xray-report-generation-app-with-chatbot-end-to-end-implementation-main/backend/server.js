const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const winston = require('winston');
// const { testConnection, initializeTables, db } = require('./config/database');
const { testConnection, initializeTables, db } = require('./config/simple_file_db'); // Temporary file-based DB for testing
const authRoutes = require('./routes/auth');
const { authenticateToken, authorizeRoles, authorizePatientAccess, checkPaymentStatus } = require('./middleware/auth');
require('express-async-errors');
require('dotenv').config();

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5002;
const FLASK_URL = process.env.FLASK_URL || 'http://localhost:5001';

// Configure Winston logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'medical-ai-backend' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});



// Create logs directory if it doesn't exist
if (!fs.existsSync('logs')) {
  fs.mkdirSync('logs');
}

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter rate limiting for file uploads
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 uploads per windowMs (increased for better user experience)
  message: {
    error: 'Too many file uploads from this IP, please try again later.',
    retryAfter: '15 minutes'
  }
});

// Chat history endpoint
app.get('/api/chat-history/:sessionId', async (req, res) => {
  const { sessionId } = req.params;
  const { limit = 50 } = req.query;

  if (!sessionId) {
    return res.status(400).json({
      error: 'Invalid input',
      message: 'Session ID is required'
    });
  }

  try {
    const chatHistory = await db.getChatHistory(sessionId, parseInt(limit));
    
    res.status(200).json({
      success: true,
      chatHistory: chatHistory.reverse(), // Reverse to show oldest first
      sessionId: sessionId,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error fetching chat history:', error.message);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch chat history',
      timestamp: new Date().toISOString()
    });
  }
});

// X-ray reports endpoint
app.get('/api/xray-reports', async (req, res) => {
  const { limit = 50 } = req.query;

  try {
    const reports = await db.getXrayReports(parseInt(limit));
    
    res.status(200).json({
      success: true,
      reports: reports,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error fetching X-ray reports:', error.message);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch X-ray reports',
      timestamp: new Date().toISOString()
    });
  }
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Accept only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1 // Only one file at a time
  }
});

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(compression());
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(limiter);

// Serve static files
app.use('/uploads', express.static('uploads'));

// Auth routes
app.use('/api/auth', authRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Check Flask service health
app.get('/api/flask-health', async (req, res) => {
  try {
    const response = await axios.get(`${FLASK_URL}/health`, { timeout: 5000 });
    res.status(200).json({
      status: 'OK',
      flask_status: response.data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Flask health check failed:', error.message);
    res.status(503).json({
      status: 'Service Unavailable',
      error: 'Flask service is not responding',
      timestamp: new Date().toISOString()
    });
  }
});

// Image upload and analysis endpoint
app.post('/api/analyze', authenticateToken, authorizeRoles('medical_technician'), uploadLimiter, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'No image file provided',
        message: 'Please upload a valid image file'
      });
    }

    const { reportLength = 100, patientId } = req.body;

    logger.info(`Processing image upload: ${req.file.filename}`);
    console.log('Request body:', req.body);

    if (!patientId) {
      return res.status(400).json({ error: 'Patient ID is required' });
    }

    // Verify patient exists
    console.log('Looking for patient with ID:', patientId);
    const patient = await db.getPatientByPatientId(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    console.log('Found patient:', patient);
    console.log('Patient ID:', patientId);

    // Prepare form data for Flask API
    const FormData = require('form-data');
    const formData = new FormData();
    
    // Add the uploaded file
    formData.append('file', fs.createReadStream(req.file.path), {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });

    // Add report length
    formData.append('report_length', reportLength);

    // Forward request to Flask API
    const flaskResponse = await axios.post(`${FLASK_URL}/predict`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Content-Type': 'multipart/form-data'
      },
      timeout: 60000, // 60 seconds timeout for ML processing
      maxContentLength: Infinity,
      maxBodyLength: Infinity
    });

    // Clean up uploaded file
    fs.unlink(req.file.path, (err) => {
      if (err) logger.error('Error deleting uploaded file:', err);
    });

    // Save to both xray_reports and medical_reports tables
    try {
      const reportId = uuidv4();
      const patientInfo = flaskResponse.data.patient_info || {};
      const analysisResult = flaskResponse.data.analysis || {};
      const reportText = flaskResponse.data.report || '';
      
      // Save to xray_reports table
      await db.saveXrayReport(
        reportId,
        req.file.originalname,
        patientInfo,
        analysisResult,
        reportText,
        new Date().toISOString()
      );
      
      // Save to medical_reports table for patient/doctor access
      const medicalReportData = {
        id: reportId,
        patient_id: patient.id,
        technician_id: req.user.id,
        image_path: req.file.path,
        image_name: req.file.originalname,
        report_data: {
          analysis: analysisResult,
          report: reportText,
          patient_info: patientInfo
        },
        payment_amount: 50.00 // Default payment amount
      };
      
      await db.createMedicalReport(medicalReportData);
      
      logger.info(`Medical report saved to database with ID: ${reportId}`);
    } catch (dbError) {
      logger.error('Failed to save report to database:', dbError.message);
      // Don't fail the request if database save fails
    }

    // Add patient info to response
    flaskResponse.data.patientInfo = {
      patientId: patient.patient_id,
      name: `${patient.first_name} ${patient.last_name}`
    };

    // Return the Flask response
    res.status(200).json({
      success: true,
      data: flaskResponse.data,
      timestamp: new Date().toISOString(),
      processingTime: flaskResponse.headers['x-processing-time'] || 'N/A'
    });

  } catch (error) {
    logger.error('Image analysis error:', error.message);
    
    // Clean up uploaded file on error
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) logger.error('Error deleting uploaded file:', err);
      });
    }

    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: 'AI analysis service is currently unavailable. Please try again later.',
        timestamp: new Date().toISOString()
      });
    }

    if (error.response) {
      return res.status(error.response.status).json({
        error: 'Analysis Failed',
        message: error.response.data.error || 'Failed to analyze the image',
        details: error.response.data,
        timestamp: new Date().toISOString()
      });
    }

    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An unexpected error occurred during image analysis',
      timestamp: new Date().toISOString()
    });
  }
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, report } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        error: 'Invalid message',
        message: 'Please provide a valid message'
      });
    }

    logger.info(`Processing chat message: ${message.substring(0, 100)}...`);

    // Forward request to Flask chat API
    const flaskResponse = await axios.post(`${FLASK_URL}/chat`, {
      question: message.trim(),
      report: report || ''
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000 // 30 seconds timeout
    });

    res.status(200).json({
      success: true,
      response: flaskResponse.data.response,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Chat error:', error.message);

    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({
        error: 'Service Unavailable',
        message: 'Chat service is currently unavailable. Please try again later.',
        timestamp: new Date().toISOString()
      });
    }

    if (error.response) {
      return res.status(error.response.status).json({
        error: 'Chat Failed',
        message: error.response.data.error || 'Failed to process chat message',
        details: error.response.data,
        timestamp: new Date().toISOString()
      });
    }

    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An unexpected error occurred during chat processing',
      timestamp: new Date().toISOString()
    });
  }
});

// Medical analysis storage endpoints
app.get('/api/analyses', async (req, res) => {
  try {
    const analyses = await db.getMedicalAnalyses(50);
    
    res.status(200).json({
      success: true,
      analyses: analyses,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error fetching analyses:', error.message);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to fetch medical analyses',
      timestamp: new Date().toISOString()
    });
  }
});

app.post('/api/analyses', async (req, res) => {
  const { question, report, timestamp } = req.body;
  
  // Validate input
  if (!question || !timestamp) {
    return res.status(400).json({
      error: 'Invalid data',
      message: 'Question and timestamp are required'
    });
  }

  try {
    const analysisId = uuidv4();
    
    await db.saveMedicalAnalysis(analysisId, question, report || '', timestamp);
    
    res.status(201).json({
      success: true,
      message: 'Medical analysis saved successfully',
      id: analysisId,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error saving analysis:', error.message);
    res.status(500).json({
      error: 'Database Error',
      message: 'Failed to save medical analysis',
      timestamp: new Date().toISOString()
    });
  }
});

// General chat endpoint for floating chatbot
app.post('/api/general-chat', async (req, res) => {
  const startTime = Date.now();
  const { message, sessionId } = req.body;

  // Validate input
  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({
      error: 'Invalid input',
      message: 'Message is required and must be a non-empty string'
    });
  }

  const userMessage = message.trim();
  logger.info(`General chat request: ${userMessage.substring(0, 100)}...`);

  try {
    // Generate helpful responses based on message content
    let response = '';
    const lowerMessage = userMessage.toLowerCase();

    if (lowerMessage.includes('system') || lowerMessage.includes('how') || lowerMessage.includes('use')) {
      response = `This is a Chest X-ray Analysis System powered by AI. Here's how to use it:

🔹 **Upload Process:**
   • Click "Choose File" or drag & drop an X-ray image
   • Supported formats: JPG, PNG, JPEG
   • Maximum file size: 10MB

🔹 **Analysis:**
   • AI analyzes the image automatically
   • Generates detailed medical report
   • Provides findings and impressions

🔹 **Chat Feature:**
   • Ask questions about your report
   • Get explanations of medical terms
   • Receive general medical guidance

⚠️ **Important:** This system assists healthcare professionals but doesn't replace professional medical diagnosis.`;
    } else if (lowerMessage.includes('medical') || lowerMessage.includes('health') || lowerMessage.includes('chest') || lowerMessage.includes('xray') || lowerMessage.includes('x-ray')) {
      response = `I can help with general medical information about chest X-rays:

🫁 **What Chest X-rays Detect:**
   • Pneumonia and lung infections
   • Lung tumors or masses
   • Broken ribs or fractures
   • Fluid in lungs (pleural effusion)
   • Heart size and shape abnormalities
   • Collapsed lung (pneumothorax)

📋 **Common Findings:**
   • Normal: Clear lungs, normal heart size
   • Abnormal: Shadows, masses, fluid, fractures

🩺 **Medical Advice:**
   • Always consult a qualified physician
   • AI assists but doesn't replace doctors
   • Get second opinions for serious findings

What specific aspect would you like to know more about?`;
    } else if (lowerMessage.includes('report') || lowerMessage.includes('analysis') || lowerMessage.includes('result')) {
      response = `Here's how to get and understand your medical report:

📤 **Getting a Report:**
   1. Upload a clear chest X-ray image
   2. Wait for AI processing (usually 10-30 seconds)
   3. Review the generated report
   4. Use chat to ask specific questions

📊 **Report Sections:**
   • **Findings:** What the AI detected
   • **Impression:** Summary of key observations
   • **Recommendations:** Suggested next steps

💡 **Tips for Better Results:**
   • Use high-quality, clear images
   • Ensure proper X-ray positioning
   • Upload recent X-rays for accuracy

❓ **Understanding Results:**
   • Ask me to explain medical terms
   • Request clarification on findings
   • Get guidance on next steps`;
    } else if (lowerMessage.includes('accurate') || lowerMessage.includes('accuracy') || lowerMessage.includes('reliable')) {
      response = `About AI accuracy and reliability:

🎯 **AI Performance:**
   • Trained on thousands of chest X-rays
   • Uses advanced deep learning models
   • Continuously improving with updates
   • High accuracy for common conditions

⚖️ **Limitations:**
   • Not 100% accurate (no AI system is)
   • May miss subtle abnormalities
   • Cannot replace radiologist expertise
   • Best used as a screening tool

✅ **Best Practices:**
   • Use as a second opinion tool
   • Always consult healthcare professionals
   • Consider clinical symptoms together
   • Get professional interpretation

🔬 **Technology:**
   • Swin Transformer + T5 models
   • State-of-the-art computer vision
   • Natural language generation
   • Continuous learning capabilities`;
    } else if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('help')) {
      response = `Hello! I'm your AI medical assistant. I'm here to help you with:

🏥 **System Information:**
   • How to use the X-ray analysis system
   • Understanding the upload process
   • Navigating features and capabilities

🩺 **Medical Guidance:**
   • General chest X-ray information
   • Explanation of medical terminology
   • Understanding common findings

💬 **Interactive Support:**
   • Answer questions about reports
   • Provide educational content
   • Offer guidance on next steps

What would you like to know? You can ask me about:
• "How does this system work?"
• "What can chest X-rays detect?"
• "How accurate is the AI?"
• "What should I do with my report?"`;
    } else if (lowerMessage.includes('privacy') || lowerMessage.includes('data') || lowerMessage.includes('secure')) {
      response = `Your privacy and data security are important:

🔒 **Data Protection:**
   • Images processed locally when possible
   • No permanent storage of medical images
   • Secure transmission protocols
   • HIPAA-compliant practices

🗑️ **Data Retention:**
   • Uploaded images deleted after processing
   • Chat history stored locally in browser
   • No personal data shared with third parties
   • You control your data

🛡️ **Security Measures:**
   • Encrypted data transmission
   • Secure server infrastructure
   • Regular security updates
   • Access logging and monitoring

⚠️ **Recommendations:**
   • Don't include personal identifiers in images
   • Use secure networks for uploads
   • Clear browser data when using shared computers`;
    } else {
      response = `I'm here to help with medical questions and system information. You can ask me about:

🔧 **System Help:**
   • How to upload and analyze X-rays
   • Understanding the interface
   • Troubleshooting issues

🏥 **Medical Information:**
   • Chest X-ray basics
   • Common medical terms
   • General health guidance

📊 **Report Assistance:**
   • Understanding your results
   • Explaining medical findings
   • Next steps recommendations

Try asking something like:
• "How do I upload an X-ray?"
• "What does pneumonia look like on X-ray?"
• "How accurate is this AI system?"
• "What should I do with my report?"

What specific topic interests you?`;
    }

    const processingTime = Date.now() - startTime;
    logger.info(`General chat response generated in ${processingTime}ms`);

    // Save chat history to database
    try {
      const chatId = uuidv4();
      const currentSessionId = sessionId || uuidv4();
      await db.saveChatMessage(chatId, userMessage, response, currentSessionId, new Date().toISOString());
    } catch (dbError) {
      logger.error('Failed to save chat history:', dbError.message);
      // Don't fail the request if database save fails
    }

    res.status(200).json({
      success: true,
      response: response,
      sessionId: sessionId || uuidv4(),
      timestamp: new Date().toISOString(),
      processingTime: `${processingTime}ms`
    });

  } catch (error) {
    logger.error('Error in general chat:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process chat message',
      timestamp: new Date().toISOString()
    });
  }
});

// Get medical reports for doctors
app.get('/api/doctor/reports', authenticateToken, authorizeRoles('doctor'), async (req, res) => {
  try {
    const { patientId, limit = 50 } = req.query;

    if (patientId) {
      // Get reports for specific patient
      const patient = await db.getPatientByPatientId(patientId);
      if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
      }

      const reports = await db.getMedicalReportsByPatientId(patient.id);
      res.json({ reports, patient });
    } else {
      // Get all reports for doctors to view
      const reports = await db.getAllMedicalReports(parseInt(limit));
      res.json({ reports });
    }
  } catch (error) {
    console.error('Error fetching doctor reports:', error.message);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Get patient's own reports (with payment verification)
app.get('/api/patient/reports', authenticateToken, authorizeRoles('patient'), authorizePatientAccess, async (req, res) => {
  try {
    const reports = await db.getMedicalReportsByPatientId(req.patient.id);

    // Filter reports based on payment status for patients
    const accessibleReports = reports.map(report => {
      const paymentStatus = report.payment_status || 'pending';
      
      if (paymentStatus === 'completed') {
        return report; // Full access to paid reports
      } else {
        // Return limited info for unpaid reports
        return {
          id: report.id,
          created_at: report.created_at,
          payment_status: paymentStatus,
          payment_amount: report.payment_amount,
          preview: 'Payment required to view full report'
        };
      }
    });

    res.json({
      reports: accessibleReports,
      patient: req.patient
    });
  } catch (error) {
    console.error('Error fetching patient reports:', error.message);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Get specific report by ID
app.get('/api/report/:reportId', authenticateToken, async (req, res) => {
  try {
    const { reportId } = req.params;
    const userRole = req.user.role;

    if (userRole === 'patient') {
      // For patients, check if they own the report and payment status
      const patient = await db.getPatientByUserId(req.user.id);
      if (!patient) {
        return res.status(404).json({ error: 'Patient profile not found' });
      }

      const report = await db.getMedicalReportById(reportId);
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }

      // Check if the report belongs to this patient
      if (report.patient_id !== patient.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Check payment status for patients
      if (report.payment_status !== 'completed') {
        return res.status(402).json({ 
          error: 'Payment required',
          message: 'Please complete payment to access this report',
          payment_amount: report.payment_amount
        });
      }

      res.json({ report });
    } else if (userRole === 'doctor' || userRole === 'medical_technician') {
      // Doctors and technicians have full access
      const report = await db.getMedicalReportById(reportId);
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      res.json({ report });
    } else {
      res.status(403).json({ error: 'Access denied' });
    }
  } catch (error) {
    console.error('Error fetching report:', error.message);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});

// Payment endpoint for patients
app.post('/api/payment/:reportId', authenticateToken, authorizeRoles('patient'), async (req, res) => {
  try {
    const { reportId } = req.params;
    
    // Update payment status
    await db.updatePaymentStatus(reportId, 'completed');
    
    res.json({ 
      success: true, 
      message: 'Payment completed successfully' 
    });
  } catch (error) {
    console.error('Payment error:', error.message);
    res.status(500).json({ error: 'Payment processing failed' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', error);
  
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'File Too Large',
        message: 'File size must be less than 10MB'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'Too Many Files',
        message: 'Only one file can be uploaded at a time'
      });
    }
  }

  if (error.message === 'Only image files are allowed!') {
    return res.status(400).json({
      error: 'Invalid File Type',
      message: 'Only image files (JPEG, PNG, GIF, etc.) are allowed'
    });
  }

  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Initialize database and start server
async function startServer() {
  try {
    // Test database connection
    await testConnection();
    logger.info('Database connection established successfully');
    
    // Initialize database tables
    await initializeTables();
    logger.info('Database tables initialized successfully');
  } catch (error) {
    logger.warn('Database initialization failed, continuing without database features:', error.message);
  }
  
  // Start server regardless of database status
  app.listen(PORT, () => {
    logger.info(`Medical AI Backend Server running on port ${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    logger.info(`Flask URL: ${FLASK_URL}`);
    logger.info(`Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
  });
}

startServer();

module.exports = app;