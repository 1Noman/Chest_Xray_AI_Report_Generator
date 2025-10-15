const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const { testConnection, initializeTables, db } = require('./config/simple_file_db');

const app = express();
const PORT = process.env.PORT || 5007;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Multer for file uploads
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is working!', timestamp: new Date().toISOString() });
});

// Simple auth middleware for testing
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }
  
  // For testing, just check if token starts with 'test-jwt-token'
  if (token.startsWith('test-jwt-token')) {
    req.user = { id: '3d6bc237-fcc9-4b5d-84f1-7c614a511c3e', role: 'medical_technician' }; // Mock technician user
    next();
  } else {
    res.status(403).json({ error: 'Invalid token' });
  }
};

// Role authorization middleware
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
    }
    
    next();
  };
};

// Profile endpoint for authentication check
app.get('/api/auth/profile', authenticateToken, async (req, res) => {
  try {
    const user = await db.getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Get patient data if user is a patient
    let patientData = null;
    if (user.role === 'patient') {
      patientData = await db.getPatientByUserId(user.id);
    }
    
    res.json({
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        first_name: user.first_name,
        last_name: user.last_name
      },
      patient: patientData
    });
  } catch (error) {
    console.error('Profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// Generate unique patient ID
function generatePatientId() {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `P${timestamp}${random}`;
}

// Get treatments for a patient
app.get('/api/treatments/:patient_id', authenticateToken, async (req, res) => {
  try {
    const { patient_id } = req.params;
    const userRole = req.user.role;
    
    // Verify patient access
    if (userRole === 'patient') {
      const patient = await db.getPatientByUserId(req.user.id);
      if (!patient || patient.patient_id !== patient_id) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }
    
    // Mock treatments data for testing
    const mockTreatments = [
      {
        id: 'treatment-001',
        patient_id: patient_id,
        doctor_id: 'doctor-001',
        doctor_name: 'Sarah Johnson',
        diagnosis: 'Mild Pneumonia',
        treatment: 'Prescribed antibiotics (Amoxicillin 500mg, 3 times daily for 7 days).\nRest and increased fluid intake recommended.\nFollow-up in 1 week to monitor progress.',
        medication: 'Amoxicillin 500mg - Take 3 times daily with food for 7 days\nIbuprofen 400mg - As needed for pain/fever (max 3 times daily)',
        notes: 'Patient responded well to initial treatment. Monitor for any adverse reactions to antibiotics.',
        follow_up_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'treatment-002',
        patient_id: patient_id,
        doctor_id: 'doctor-002',
        doctor_name: 'Michael Chen',
        diagnosis: 'Routine Check-up',
        treatment: 'Regular health assessment completed.\nAll vital signs within normal range.\nContinue current lifestyle and diet.',
        medication: null,
        notes: 'Patient in good health. Recommend annual check-ups.',
        follow_up_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    
    res.json({ treatments: mockTreatments });
  } catch (error) {
    console.error('Error fetching treatments:', error);
    res.status(500).json({ error: 'Failed to fetch treatments' });
  }
});

// Alternative endpoint for treatments/patient/:patientId (used by PatientDashboard)
app.get('/api/treatments/patient/:patientId', authenticateToken, async (req, res) => {
  try {
    const { patientId } = req.params;
    const userRole = req.user.role;
    
    // Verify patient access
    if (userRole === 'patient') {
      const patient = await db.getPatientByUserId(req.user.id);
      if (!patient || patient.patient_id !== patientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }
    
    // Mock treatments data for testing
    const mockTreatments = [
      {
        id: 'treatment-001',
        patient_id: patientId,
        doctor_id: 'doctor-001',
        doctor_name: 'Sarah Johnson',
        diagnosis: 'Mild Pneumonia',
        treatment: 'Prescribed antibiotics (Amoxicillin 500mg, 3 times daily for 7 days).\nRest and increased fluid intake recommended.\nFollow-up in 1 week to monitor progress.',
        medication: 'Amoxicillin 500mg - Take 3 times daily with food for 7 days\nIbuprofen 400mg - As needed for pain/fever (max 3 times daily)',
        notes: 'Patient responded well to initial treatment. Monitor for any adverse reactions to antibiotics.',
        follow_up_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'treatment-002',
        patient_id: patientId,
        doctor_id: 'doctor-002',
        doctor_name: 'Michael Chen',
        diagnosis: 'Routine Check-up',
        treatment: 'Regular health assessment completed.\nAll vital signs within normal range.\nContinue current lifestyle and diet.',
        medication: null,
        notes: 'Patient in good health. Recommend annual check-ups.',
        follow_up_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      }
    ];
    
    res.json({ treatments: mockTreatments });
  } catch (error) {
    console.error('Error fetching treatments:', error);
    res.status(500).json({ error: 'Failed to fetch treatments' });
  }
});

// Create treatment (for doctors)
app.post('/api/treatments', authenticateToken, authorizeRoles('doctor'), async (req, res) => {
  try {
    const { patient_id, diagnosis, treatment, medication, notes, follow_up_date } = req.body;
    
    if (!patient_id || !diagnosis || !treatment) {
      return res.status(400).json({ error: 'Patient ID, diagnosis, and treatment are required' });
    }
    
    // Check if patient exists
    const patient = await db.getPatientByPatientId(patient_id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    
    // Get doctor info
    const doctor = await db.getUserById(req.user.id);
    
    const treatmentData = {
      id: 'treatment-' + Date.now(),
      patient_id: patient_id,
      doctor_id: req.user.id,
      doctor_name: `${doctor.first_name} ${doctor.last_name}`,
      diagnosis: diagnosis,
      treatment: treatment,
      medication: medication || null,
      notes: notes || null,
      follow_up_date: follow_up_date || null,
      created_at: new Date().toISOString()
    };
    
    // In a real app, save to database
    // await db.createTreatment(treatmentData);
    
    res.json({
      success: true,
      message: 'Treatment created successfully',
      treatment: treatmentData
    });
  } catch (error) {
    console.error('Error creating treatment:', error);
    res.status(500).json({ error: 'Failed to create treatment' });
  }
});

// Test signup endpoint
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, role, first_name, last_name, phone, date_of_birth, gender, address, emergency_contact } = req.body;

    // Basic validation
    if (!email || !password || !role || !first_name || !last_name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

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
    let patientData = null;
    if (role === 'patient') {
      const patientId = generatePatientId();
      patientData = {
        id: uuidv4(),
        user_id: userId,
        patient_id: patientId,
        first_name,
        last_name,
        date_of_birth: date_of_birth || null,
        gender: gender || null,
        address: address || null,
        emergency_contact: emergency_contact || null,
        medical_history: null
      };

      await db.createPatient(patientData);
    }

    // Generate token
    const token = 'test-jwt-token-' + Date.now();

    console.log(`New user registered: ${email} (${role})`);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: userId,
        email,
        role,
        first_name,
        last_name,
        phone: phone || null
      },
      patient: patientData
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

// Test login endpoint
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt for:', email);
    
    const user = await db.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Verify password using bcrypt
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = 'test-jwt-token-' + Date.now();
    
    // Get patient data if user is a patient
    let patientData = null;
    if (user.role === 'patient') {
      patientData = await db.getPatientByUserId(user.id);
    }
    
    res.json({ 
      token, 
      user: { 
        id: user.id, 
        email: user.email, 
        role: user.role, 
        first_name: user.first_name, 
        last_name: user.last_name 
      },
      patient: patientData
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// Forgot password endpoint
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    const user = await db.getUserByEmail(email);
    if (!user) {
      // Don't reveal if email exists or not for security
      return res.json({ message: 'If the email exists, a password reset link has been sent.' });
    }
    
    // Generate reset token
    const resetToken = uuidv4();
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now
    
    // Update user with reset token
    await db.updateUserResetToken(user.id, resetToken, resetTokenExpiry);
    
    // In a real app, you would send an email here
    console.log(`Password reset token for ${email}: ${resetToken}`);
    console.log(`Reset link: http://localhost:3000/reset-password?token=${resetToken}`);
    
    res.json({ message: 'If the email exists, a password reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to process forgot password request' });
  }
});

// Reset password endpoint
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    
    const user = await db.getUserByResetToken(token);
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }
    
    // Check if token is expired
    if (new Date() > new Date(user.reset_token_expiry)) {
      return res.status(400).json({ error: 'Reset token has expired' });
    }
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    // Update password and clear reset token
    await db.updateUserPassword(user.id, hashedPassword);
    await db.clearUserResetToken(user.id);
    
    res.json({ message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
});

// Patient reports endpoint
app.get('/api/patient/reports', authenticateToken, async (req, res) => {
  try {
    console.log('Patient reports request from user:', req.user.id);
    
    // Get patient info
    const patient = await db.getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    
    // Get reports for this patient
    const reports = await db.getMedicalReportsByPatientId(patient.patient_id);
    
    res.json({
      success: true,
      reports: reports,
      patient_info: {
        patient_id: patient.patient_id,
        name: `${patient.first_name} ${patient.last_name}`
      }
    });
  } catch (error) {
    console.error('Error fetching patient reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Doctor reports endpoint
app.get('/api/doctor/reports', authenticateToken, async (req, res) => {
  try {
    console.log('Doctor reports request from user:', req.user.id);
    
    const { patientId, search, limit = 50 } = req.query;
    let reports = await db.getAllMedicalReports(50);
    
    // Filter by patient ID if provided
    if (patientId) {
      reports = reports.filter(report => report.patient_id === patientId);
    }
    
    // Filter by search term (patient name or ID)
    if (search) {
      const searchLower = search.toLowerCase();
      reports = reports.filter(report => 
        report.patient_id?.toLowerCase().includes(searchLower) ||
        report.patient_name?.toLowerCase().includes(searchLower)
      );
    }
    
    // Apply limit
    reports = reports.slice(0, parseInt(limit));
    
    res.json({
      success: true,
      reports: reports
    });
  } catch (error) {
    console.error('Error fetching doctor reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is healthy', timestamp: new Date().toISOString() });
});

// Get all patients for technician dashboard
app.get('/api/patients', authenticateToken, authorizeRoles('medical_technician', 'doctor'), async (req, res) => {
  try {
    const { search, limit = 50 } = req.query;
    let patients = await db.getAllPatients();
    
    // Filter by search term (patient ID or name)
    if (search) {
      const searchLower = search.toLowerCase();
      patients = patients.filter(patient => 
        patient.patient_id?.toLowerCase().includes(searchLower) ||
        patient.first_name?.toLowerCase().includes(searchLower) ||
        patient.last_name?.toLowerCase().includes(searchLower) ||
        `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchLower)
      );
    }
    
    // Apply limit
    patients = patients.slice(0, parseInt(limit));
    
    res.json({
      success: true,
      patients: patients
    });
  } catch (error) {
    console.error('Error fetching patients:', error);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
});

// Get patient by ID for technicians and doctors
app.get('/api/patient/:patientId', authenticateToken, authorizeRoles('medical_technician', 'doctor'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const patient = await db.getPatientByPatientId(patientId);
    
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    
    res.json({
      success: true,
      patient: patient
    });
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({ error: 'Failed to fetch patient' });
  }
});

// Add treatment notes (for doctors)
app.post('/api/patient/:patientId/treatment', authenticateToken, authorizeRoles('doctor'), async (req, res) => {
  try {
    const { patientId } = req.params;
    const { treatment_notes, diagnosis, medications, follow_up_date } = req.body;
    
    // Check if patient exists
    const patient = await db.getPatientByPatientId(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    
    // Create treatment record
    const treatmentData = {
      id: uuidv4(),
      patient_id: patientId,
      doctor_id: req.user.id,
      doctor_name: `${req.user.first_name} ${req.user.last_name}`,
      treatment_notes: treatment_notes || '',
      diagnosis: diagnosis || '',
      medications: medications || '',
      follow_up_date: follow_up_date || null,
      created_at: new Date().toISOString()
    };
    
    await db.createTreatment(treatmentData);
    
    res.json({
      success: true,
      message: 'Treatment added successfully',
      treatment: treatmentData
    });
  } catch (error) {
    console.error('Error adding treatment:', error);
    res.status(500).json({ error: 'Failed to add treatment' });
  }
});

// Get treatments for a patient
app.get('/api/patient/:patientId/treatments', authenticateToken, async (req, res) => {
  try {
    const { patientId } = req.params;
    const userRole = req.user.role;
    
    // Patients can only view their own treatments
    if (userRole === 'patient') {
      const patient = await db.getPatientByUserId(req.user.id);
      if (!patient || patient.patient_id !== patientId) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }
    
    const treatments = await db.getTreatmentsByPatientId(patientId);
    
    res.json({
      success: true,
      treatments: treatments
    });
  } catch (error) {
    console.error('Error fetching treatments:', error);
    res.status(500).json({ error: 'Failed to fetch treatments' });
  }
});

// Payment processing endpoint
app.post('/api/payment/process', authenticateToken, async (req, res) => {
  try {
    const { patient_id, amount, payment_method } = req.body;
    const userRole = req.user.role;
    
    // Verify patient access
    if (userRole === 'patient') {
      const patient = await db.getPatientByUserId(req.user.id);
      if (!patient || patient.patient_id !== patient_id) {
        return res.status(403).json({ error: 'Access denied' });
      }
    }
    
    // Simulate payment processing
    const paymentData = {
      id: uuidv4(),
      patient_id: patient_id,
      amount: parseFloat(amount),
      payment_method: payment_method || 'card',
      status: 'completed',
      transaction_id: 'txn_' + Date.now(),
      created_at: new Date().toISOString()
    };
    
    await db.createPayment(paymentData);
    
    // Update report payment status
    await db.updatePaymentStatus(patient_id, 'paid');
    
    res.json({
      success: true,
      message: 'Payment processed successfully',
      payment: paymentData
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    res.status(500).json({ error: 'Failed to process payment' });
  }
});

// Image analysis endpoint for technicians
app.post('/api/analyze', authenticateToken, authorizeRoles('medical_technician'), upload.single('image'), async (req, res) => {
  try {
    console.log('=== ANALYZE ENDPOINT DEBUG ===');
    console.log('User:', req.user);
    console.log('File:', req.file);
    console.log('Body:', req.body);
    
    const { patientId, reportLength } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }
    
    if (!patientId) {
      return res.status(400).json({ error: 'Patient ID is required' });
    }
    
    // Check if patient exists
    const patient = await db.getPatientByPatientId(patientId);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    
    // Simulate AI analysis with a mock response
    const mockAnalysis = `
CHEST X-RAY ANALYSIS REPORT

Patient ID: ${patientId}
Patient Name: ${patient.first_name} ${patient.last_name}
Date: ${new Date().toLocaleDateString()}
Time: ${new Date().toLocaleTimeString()}

FINDINGS:
- Lungs appear clear with no signs of consolidation
- Heart size and shape are within normal limits
- No pleural effusion detected
- Diaphragm contours are normal
- Bone structures appear intact

IMPRESSION:
Normal chest X-ray. No acute cardiopulmonary abnormalities detected.

RECOMMENDATIONS:
- Continue routine health monitoring
- Follow up as clinically indicated

Note: This is a simulated analysis for testing purposes.
    `;
    
    // Create medical report record
    const reportData = {
      id: 'report-' + Date.now(),
      patient_id: patientId,
      patient_name: `${patient.first_name} ${patient.last_name}`,
      technician_id: req.user.id,
      image_path: req.file.path,
      image_name: req.file.originalname,
      analysis: mockAnalysis.trim(),
      status: 'completed',
      payment_status: 'pending',
      payment_amount: 50.00,
      created_at: new Date().toISOString()
    };
    
    await db.createMedicalReport(reportData);
    
    console.log('✅ Analysis completed and report created');
    
    res.json({
      success: true,
      message: 'X-ray analysis completed successfully',
      report: {
        id: reportData.id,
        analysis: mockAnalysis.trim(),
        patient_id: patientId,
        patient_name: reportData.patient_name,
        status: 'completed',
        created_at: reportData.created_at
      }
    });
    
  } catch (error) {
     console.error('Error in /api/analyze:', error);
     res.status(500).json({ error: 'Analysis failed. Please try again.' });
   }
 });
 
 // Initialize and start server
async function startServer() {
  try {
    await testConnection();
    await initializeTables();
    
    // Create some test medical reports
    setTimeout(async () => {
      try {
        // Create test reports for different patients
        const testReports = [
          {
            id: 'report-001',
            patient_id: 'patient-001',
            patient_name: 'John Doe',
            technician_id: 'tech-001',
            image_path: '/uploads/xray1.jpg',
            image_name: 'chest_xray_001.jpg',
            analysis: 'Normal chest X-ray. No acute cardiopulmonary abnormalities detected.',
            status: 'completed',
            payment_status: 'completed',
            payment_amount: 50.00,
            created_at: new Date().toISOString()
          },
          {
            id: 'report-002',
            patient_id: 'patient-002', 
            patient_name: 'Jane Smith',
            technician_id: 'tech-001',
            image_path: '/uploads/xray2.jpg',
            image_name: 'chest_xray_002.jpg',
            analysis: 'Mild pneumonia detected in the lower left lobe. Recommend antibiotic treatment.',
            status: 'completed',
            payment_status: 'completed',
            payment_amount: 50.00,
            created_at: new Date(Date.now() - 86400000).toISOString() // 1 day ago
          },
          {
            id: 'report-003',
            patient_id: 'patient-003',
            patient_name: 'Bob Johnson', 
            technician_id: 'tech-001',
            image_path: '/uploads/xray3.jpg',
            image_name: 'chest_xray_003.jpg',
            analysis: 'Processing in progress...',
            status: 'processing',
            payment_status: 'pending',
            payment_amount: 50.00,
            created_at: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
          }
        ];

        // Save test reports to file database
        for (const report of testReports) {
          await db.createMedicalReport(report);
        }
        
        console.log('✅ Test medical reports created successfully');
       } catch (error) {
         console.error('❌ Error creating test reports:', error.message);
       }
     }, 1000);

// Medical analyses endpoint for TechnicianDashboard
app.get('/api/medical-analyses', authenticateToken, authorizeRoles('medical_technician', 'doctor'), async (req, res) => {
  try {
    const reports = await db.getAllMedicalReports();
    
    // Transform reports to match expected format
    const analyses = reports.map(report => ({
      id: report.id,
      patient_id: report.patient_id,
      patient_name: report.patient_name,
      technician_id: report.technician_id,
      image_path: report.image_path,
      image_name: report.image_name,
      analysis: report.analysis,
      status: report.status,
      payment_status: report.payment_status,
      payment_amount: report.payment_amount,
      created_at: report.created_at
    }));
    
    res.json({
      success: true,
      analyses: analyses
    });
  } catch (error) {
    console.error('Error fetching medical analyses:', error);
    res.status(500).json({ error: 'Failed to fetch medical analyses' });
  }
});

// General chat endpoint for FloatingChatbot
app.post('/api/general-chat', async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }
    
    // Mock AI response for testing
    const mockResponses = [
      "I understand you're asking about medical information. Please consult with a healthcare professional for accurate medical advice.",
      "Thank you for your question. For specific medical concerns, I recommend speaking with your doctor.",
      "I'm here to help with general information. For medical diagnosis or treatment, please contact a medical professional.",
      "That's an interesting question. For health-related matters, it's always best to consult with qualified medical staff."
    ];
    
    const randomResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
    
    res.json({
      success: true,
      response: randomResponse,
      sessionId: sessionId || 'default-session'
    });
  } catch (error) {
    console.error('Error in general chat:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Chat history endpoint for ReportChatbot
app.get('/api/chat-history/:reportId', authenticateToken, async (req, res) => {
  try {
    const { reportId } = req.params;
    
    // Mock chat history data
    const mockChatHistory = [
      {
        id: 'chat-001',
        message: 'What does this X-ray show?',
        response: 'Based on the analysis, this chest X-ray shows normal lung fields with no acute abnormalities.',
        timestamp: new Date(Date.now() - 3600000).toISOString()
      },
      {
        id: 'chat-002', 
        message: 'Are there any concerns I should be aware of?',
        response: 'The X-ray appears normal. However, please consult with your doctor for a complete medical evaluation.',
        timestamp: new Date(Date.now() - 1800000).toISOString()
      }
    ];
    
    res.json({
      success: true,
      chatHistory: mockChatHistory
    });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
});

// Chat with report endpoint for ReportChatbot
app.post('/api/chat/:reportId', authenticateToken, async (req, res) => {
  try {
    const { reportId } = req.params;
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }
    
    // Mock AI response based on report
    const mockResponses = [
      "Based on your X-ray report, I can provide general information. For specific medical advice, please consult your healthcare provider.",
      "Your X-ray analysis shows specific findings. I recommend discussing these results with your doctor for proper interpretation.",
      "Thank you for your question about the report. For detailed medical guidance, please speak with a qualified healthcare professional."
    ];
    
    const randomResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
    
    res.json({
      success: true,
      response: randomResponse,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error in report chat:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// Payment endpoint for PatientDashboard
app.post('/api/payment/:reportId', authenticateToken, authorizeRoles('patient'), async (req, res) => {
  try {
    const { reportId } = req.params;
    const { paymentMethod, amount } = req.body;
    
    if (!paymentMethod) {
      return res.status(400).json({ error: 'Payment method is required' });
    }
    
    // Mock payment processing
    const paymentData = {
      id: 'payment-' + Date.now(),
      reportId: reportId,
      amount: amount || 50.00,
      paymentMethod: paymentMethod,
      status: 'completed',
      transactionId: 'txn-' + Math.random().toString(36).substr(2, 9),
      processedAt: new Date().toISOString()
    };
    
    res.json({
      success: true,
      message: 'Payment processed successfully',
      payment: paymentData
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    res.status(500).json({ error: 'Failed to process payment' });
  }
});

// Report detail endpoint for multiple components
app.get('/api/report/:reportId', authenticateToken, async (req, res) => {
  try {
    const { reportId } = req.params;
    
    // Mock report data
    const mockReport = {
      id: reportId,
      patient_id: 'patient-001',
      patient_name: 'John Doe',
      technician_id: 'tech-001',
      image_path: '/uploads/xray1.jpg',
      image_name: 'chest_xray_001.jpg',
      analysis: 'Normal chest X-ray. No acute cardiopulmonary abnormalities detected. Heart size and mediastinal contours appear normal. Lung fields are clear bilaterally.',
      status: 'completed',
      payment_status: 'completed',
      payment_amount: 50.00,
      created_at: new Date(Date.now() - 86400000).toISOString(),
      detailed_findings: {
        heart: 'Normal size and contour',
        lungs: 'Clear bilaterally, no infiltrates or masses',
        bones: 'No acute fractures or abnormalities',
        soft_tissues: 'Unremarkable'
      }
    };
    
    res.json({
      success: true,
      report: mockReport
    });
  } catch (error) {
    console.error('Error fetching report:', error);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});
     
     app.listen(PORT, () => {
      console.log(`✅ Test server running on http://localhost:${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();