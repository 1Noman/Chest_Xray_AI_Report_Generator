const express = require('express');
const cors = require('cors');
const axios = require('axios');
const multer = require('multer');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();
const {
  saveChatMessage,
  getChatHistory,
  saveMedicalAnalysis,
  getMedicalAnalyses,
  getMedicalAnalysisById
} = require('./utils/fileDatabase');
const { testConnection, initializeTables } = require('./config/database');
const authRoutes = require('./routes/auth');
const { authenticateToken, authorizeRoles, authorizePatientAccess, checkPaymentStatus } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5003;
const FLASK_URL = process.env.FLASK_URL || 'http://localhost:5001';

// Middleware
app.use(cors());
app.use(express.json());

// Configure multer for file uploads
const upload = multer({ dest: 'uploads/' });

// Authentication routes
app.use('/api/auth', authRoutes);

// Initialize database on startup
async function initializeApp() {
  console.log('🔄 Initializing application...');
  
  // Test database connection
  const dbConnected = await testConnection();
  if (dbConnected) {
    await initializeTables();
    console.log('✅ Database initialized successfully');
  } else {
    console.log('⚠️  Database not available, using file-based storage');
  }
}

// Call initialization
initializeApp();

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', service: 'medical-ai-backend' });
});

// Chat endpoint with history storage
app.post('/api/general-chat', async (req, res) => {
  try {
    const { message, sessionId = uuidv4() } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Simple chatbot response (can be enhanced with AI integration)
    const responses = [
      "I understand your concern. Please consult with a healthcare professional for proper medical advice.",
      "Based on general medical knowledge, I recommend discussing this with your doctor.",
      "That's an interesting question. For accurate medical information, please speak with a qualified healthcare provider.",
      "I can provide general information, but for specific medical concerns, please consult a medical professional.",
      "Thank you for your question. For personalized medical advice, I recommend scheduling an appointment with your doctor."
    ];
    
    const response = responses[Math.floor(Math.random() * responses.length)];
    
    // Save chat message to database
    saveChatMessage(sessionId, message, response);
    
    res.json({ 
      response,
      sessionId,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Get chat history endpoint
app.get('/api/chat-history/:sessionId', (req, res) => {
  try {
    const { sessionId } = req.params;
    const { limit = 50 } = req.query;
    
    const history = getChatHistory(sessionId, parseInt(limit));
    res.json({ history, sessionId });
  } catch (error) {
    console.error('Chat history error:', error);
    res.status(500).json({ error: 'Failed to retrieve chat history' });
  }
});

// Get medical analyses endpoint
app.get('/api/medical-analyses', (req, res) => {
  try {
    const { limit = 100 } = req.query;
    const analyses = getMedicalAnalyses(parseInt(limit));
    res.json({ analyses });
  } catch (error) {
    console.error('Medical analyses error:', error);
    res.status(500).json({ error: 'Failed to retrieve medical analyses' });
  }
});

// Get specific medical analysis endpoint
app.get('/api/medical-analysis/:id', (req, res) => {
  try {
    const { id } = req.params;
    const analysis = getMedicalAnalysisById(id);
    
    if (!analysis) {
      return res.status(404).json({ error: 'Medical analysis not found' });
    }
    
    res.json({ analysis });
  } catch (error) {
    console.error('Medical analysis error:', error);
    res.status(500).json({ error: 'Failed to retrieve medical analysis' });
  }
});

// X-ray analysis endpoint (for Medical Technicians)
app.post('/api/analyze', authenticateToken, authorizeRoles('medical_technician'), upload.single('image'), async (req, res) => {
  try {
    const { reportLength = 100, patientId } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    if (!patientId) {
      return res.status(400).json({ error: 'Patient ID is required' });
    }

    // Verify patient exists
    const { db } = require('./config/database');
    const patient = await db.getPatientByPatientId(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    console.log('Received file:', req.file.originalname);
    console.log('Report length:', reportLength);
    console.log('Patient ID:', patientId);

    // Prepare form data for Flask API
    const formData = new FormData();
    formData.append('file', fs.createReadStream(req.file.path), {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });
    formData.append('max_length', reportLength || '100');

    // Forward request to Flask API
    const flaskResponse = await axios.post(`${FLASK_URL}/predict`, formData, {
      headers: {
        ...formData.getHeaders(),
      },
      timeout: 30000
    });

    // Save uploaded file to permanent location
    const uploadsDir = path.join(__dirname, 'uploads', 'xrays');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    const fileName = `${uuidv4()}_${req.file.originalname}`;
    const permanentPath = path.join(uploadsDir, fileName);
    fs.copyFileSync(req.file.path, permanentPath);
    
    // Clean up temporary file
    fs.unlinkSync(req.file.path);

    console.log('Flask response received successfully');
    
    // Save medical report to database
    const reportData = {
      id: uuidv4(),
      patient_id: patient.id,
      technician_id: req.user.id,
      image_path: permanentPath,
      image_name: req.file.originalname,
      report_data: flaskResponse.data,
      payment_amount: 50.00 // Default amount, can be configurable
    };
    
    await db.createMedicalReport(reportData);
    
    // Also save to file database for backward compatibility
    const analysisData = {
      patientInfo: { patientId, name: `${patient.first_name} ${patient.last_name}` },
      imageName: req.file.originalname,
      reportLength,
      analysis: flaskResponse.data
    };
    
    const savedAnalysis = saveMedicalAnalysis(analysisData);
    if (savedAnalysis) {
      flaskResponse.data.analysisId = savedAnalysis.id;
    }
    
    flaskResponse.data.reportId = reportData.id;
    flaskResponse.data.patientInfo = {
      patientId: patient.patient_id,
      name: `${patient.first_name} ${patient.last_name}`
    };
    
    res.json(flaskResponse.data);

  } catch (error) {
    console.error('Error in /api/analyze:', error.message);
    
    // Clean up uploaded file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    if (error.code === 'ECONNREFUSED') {
      return res.status(503).json({ 
        error: 'Flask ML service is not available. Please ensure the Flask server is running on port 5001.' 
      });
    }

    res.status(500).json({ 
      error: 'Failed to process image analysis',
      details: error.message 
    });
  }
});

// Get medical reports for doctors
app.get('/api/doctor/reports', authenticateToken, authorizeRoles('doctor'), async (req, res) => {
  try {
    const { db } = require('./config/database');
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
    const { db } = require('./config/database');
    const reports = await db.getMedicalReportsByPatientId(req.patient.id);
    
    // Filter reports based on payment status for patients
    const accessibleReports = reports.map(report => {
      if (report.payment_status === 'paid') {
        return report;
      } else {
        // Return limited info for unpaid reports
        return {
          id: report.id,
          image_name: report.image_name,
          status: report.status,
          payment_status: report.payment_status,
          payment_amount: report.payment_amount,
          created_at: report.created_at,
          analysis_result: null,
          report_data: null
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

// Get specific report (with role-based access)
app.get('/api/report/:reportId', authenticateToken, async (req, res) => {
  try {
    const { db } = require('./config/database');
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
        return res.status(403).json({ error: 'Access denied to this report' });
      }
      
      // Check payment status for patients
      if (report.payment_status !== 'paid') {
        return res.status(402).json({ 
          error: 'Payment required to access this report',
          paymentStatus: report.payment_status,
          amount: report.payment_amount
        });
      }
      
      res.json({ report });
    } else if (userRole === 'doctor' || userRole === 'medical_technician') {
      // Doctors and technicians can access any report
      const report = await db.getMedicalReportById(reportId);
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      
      res.json({ report });
    } else {
      return res.status(403).json({ error: 'Access denied for this role' });
    }
  } catch (error) {
    console.error('Error fetching report:', error.message);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});

// Update payment status (for testing purposes)
app.post('/api/payment/:reportId', authenticateToken, authorizeRoles('patient'), async (req, res) => {
  try {
    const { db } = require('./config/database');
    const { reportId } = req.params;
    const { paymentMethod = 'test' } = req.body;
    
    // In a real application, this would integrate with a payment processor
    // For now, we'll just mark it as paid
    await db.updatePaymentStatus(reportId, 'paid');
    
    res.json({ 
      message: 'Payment processed successfully',
      reportId,
      paymentMethod,
      status: 'paid'
    });
  } catch (error) {
    console.error('Error processing payment:', error.message);
    res.status(500).json({ error: 'Payment processing failed' });
  }
});

// Enhanced chat endpoint with report context
app.post('/api/chat/:reportId', authenticateToken, authorizeRoles('patient'), authorizePatientAccess, checkPaymentStatus, async (req, res) => {
  try {
    const { message } = req.body;
    const { reportId } = req.params;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Enhanced chatbot responses with report context
    const responses = [
      "Based on your X-ray report, I recommend discussing these findings with your doctor for a detailed explanation.",
      "Your report shows specific findings. Please consult with a healthcare professional for proper interpretation.",
      "I can see you have questions about your X-ray results. A medical professional can provide the best guidance.",
      "For questions about your specific medical report, I recommend scheduling a follow-up appointment with your doctor.",
      "Your X-ray analysis is complete. Please discuss any concerns with your healthcare provider."
    ];
    
    const response = responses[Math.floor(Math.random() * responses.length)];
    
    // Save chat message with report context
    const sessionId = `${req.patient.id}_${reportId}`;
    saveChatMessage(sessionId, message, response);
    
    res.json({ 
      response,
      sessionId,
      reportId,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Test Backend Server running on port ${PORT}`);
  console.log(`Flask URL: ${FLASK_URL}`);
});

module.exports = app;