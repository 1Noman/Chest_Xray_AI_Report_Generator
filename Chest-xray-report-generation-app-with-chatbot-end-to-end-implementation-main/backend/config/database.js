const mysql = require('mysql2/promise');
const logger = require('../utils/logger');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'medical_ai_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test database connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    logger.info('Database connection established successfully');
    connection.release();
    return true;
  } catch (error) {
    logger.warn('Database connection failed, continuing without database:', error.message);
    return false;
  }
}

// Initialize database tables
async function initializeTables() {
  let connection;
  try {
    connection = await pool.getConnection();
    
    // Create database if it doesn't exist
    await connection.execute(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
    await connection.execute(`USE ${dbConfig.database}`);
    
    // Create medical_analyses table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS medical_analyses (
        id VARCHAR(36) PRIMARY KEY,
        question TEXT NOT NULL,
        report TEXT,
        timestamp DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create chat_history table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS chat_history (
        id VARCHAR(36) PRIMARY KEY,
        message TEXT NOT NULL,
        response TEXT,
        session_id VARCHAR(36),
        timestamp DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create xray_reports table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS xray_reports (
        id VARCHAR(36) PRIMARY KEY,
        filename VARCHAR(255) NOT NULL,
        patient_info JSON,
        analysis_result JSON,
        report_text TEXT,
        timestamp DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create users table for authentication
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(36) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('medical_technician', 'doctor', 'patient') NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        phone VARCHAR(20),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    
    // Create patients table (for patient-specific information)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS patients (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) UNIQUE NOT NULL,
        patient_id VARCHAR(20) UNIQUE NOT NULL,
        date_of_birth DATE,
        gender ENUM('male', 'female', 'other'),
        address TEXT,
        emergency_contact VARCHAR(255),
        medical_history TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    
    // Create medical_reports table (enhanced version)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS medical_reports (
        id VARCHAR(36) PRIMARY KEY,
        patient_id VARCHAR(36) NOT NULL,
        technician_id VARCHAR(36) NOT NULL,
        doctor_id VARCHAR(36),
        image_path VARCHAR(500) NOT NULL,
        image_name VARCHAR(255) NOT NULL,
        report_data JSON,
        analysis_result TEXT,
        status ENUM('uploaded', 'analyzed', 'reviewed', 'completed') DEFAULT 'uploaded',
        payment_status ENUM('pending', 'paid', 'failed') DEFAULT 'pending',
        payment_amount DECIMAL(10, 2) DEFAULT 0.00,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
        FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (doctor_id) REFERENCES users(id) ON DELETE SET NULL
      )
    `);
    
    // Create payments table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS payments (
        id VARCHAR(36) PRIMARY KEY,
        report_id VARCHAR(36) NOT NULL,
        patient_id VARCHAR(36) NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        payment_method VARCHAR(50),
        transaction_id VARCHAR(255),
        status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
        payment_date TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (report_id) REFERENCES medical_reports(id) ON DELETE CASCADE,
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
      )
    `);
    
    logger.info('✅ Database tables initialized successfully');
    return true;
  } catch (error) {
    logger.error('❌ Failed to initialize database tables:', error.message);
    return false;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

// Database operations
const db = {
  // Medical analyses operations
  async saveMedicalAnalysis(id, question, report, timestamp) {
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        'INSERT INTO medical_analyses (id, question, report, timestamp) VALUES (?, ?, ?, ?)',
        [id, question, report, timestamp]
      );
      logger.info(`Medical analysis saved with ID: ${id}`);
      return true;
    } catch (error) {
      logger.error('Error saving medical analysis:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },
  
  async getMedicalAnalyses(limit = 50) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM medical_analyses ORDER BY created_at DESC LIMIT ?',
        [limit]
      );
      return rows;
    } catch (error) {
      logger.error('Error fetching medical analyses:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },
  
  // Chat history operations
  async saveChatMessage(id, message, response, sessionId, timestamp) {
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        'INSERT INTO chat_history (id, message, response, session_id, timestamp) VALUES (?, ?, ?, ?, ?)',
        [id, message, response, sessionId, timestamp]
      );
      logger.info(`Chat message saved with ID: ${id}`);
      return true;
    } catch (error) {
      logger.error('Error saving chat message:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },
  
  async getChatHistory(sessionId, limit = 50) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM chat_history WHERE session_id = ? ORDER BY created_at DESC LIMIT ?',
        [sessionId, limit]
      );
      return rows;
    } catch (error) {
      logger.error('Error fetching chat history:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },
  
  // X-ray reports operations
  async saveXrayReport(id, filename, patientInfo, analysisResult, reportText, timestamp) {
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        'INSERT INTO xray_reports (id, filename, patient_info, analysis_result, report_text, timestamp) VALUES (?, ?, ?, ?, ?, ?)',
        [id, filename, JSON.stringify(patientInfo), JSON.stringify(analysisResult), reportText, timestamp]
      );
      logger.info(`X-ray report saved with ID: ${id}`);
      return true;
    } catch (error) {
      logger.error('Error saving X-ray report:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },
  
  async getXrayReports(limit = 50) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM xray_reports ORDER BY created_at DESC LIMIT ?',
        [limit]
      );
      // Parse JSON fields
      return rows.map(row => ({
        ...row,
        patient_info: JSON.parse(row.patient_info || '{}'),
        analysis_result: JSON.parse(row.analysis_result || '{}')
      }));
    } catch (error) {
      logger.error('Error fetching X-ray reports:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  // User authentication operations
  async createUser(userData) {
    const connection = await pool.getConnection();
    try {
      const { id, email, password, role, first_name, last_name, phone } = userData;
      await connection.execute(
        'INSERT INTO users (id, email, password, role, first_name, last_name, phone) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, email, password, role, first_name, last_name, phone]
      );
      logger.info(`User created with ID: ${id}`);
      return true;
    } catch (error) {
      logger.error('Error creating user:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  async getUserByEmail(email) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM users WHERE email = ? AND is_active = true',
        [email]
      );
      return rows[0] || null;
    } catch (error) {
      logger.error('Error fetching user by email:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  async getUserById(id) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM users WHERE id = ? AND is_active = true',
        [id]
      );
      return rows[0] || null;
    } catch (error) {
      logger.error('Error fetching user by ID:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  // Patient operations
  async createPatient(patientData) {
    const connection = await pool.getConnection();
    try {
      const { id, user_id, patient_id, date_of_birth, gender, address, emergency_contact, medical_history } = patientData;
      await connection.execute(
        'INSERT INTO patients (id, user_id, patient_id, date_of_birth, gender, address, emergency_contact, medical_history) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, user_id, patient_id, date_of_birth, gender, address, emergency_contact, medical_history]
      );
      logger.info(`Patient created with ID: ${id}`);
      return true;
    } catch (error) {
      logger.error('Error creating patient:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  async getPatientByUserId(userId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM patients WHERE user_id = ?',
        [userId]
      );
      return rows[0] || null;
    } catch (error) {
      logger.error('Error fetching patient by user ID:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  async getPatientByPatientId(patientId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT p.*, u.first_name, u.last_name, u.email FROM patients p JOIN users u ON p.user_id = u.id WHERE p.patient_id = ?',
        [patientId]
      );
      return rows[0] || null;
    } catch (error) {
      logger.error('Error fetching patient by patient ID:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  // Medical reports operations
  async createMedicalReport(reportData) {
    const connection = await pool.getConnection();
    try {
      const { id, patient_id, technician_id, image_path, image_name, report_data, payment_amount } = reportData;
      await connection.execute(
        'INSERT INTO medical_reports (id, patient_id, technician_id, image_path, image_name, report_data, payment_amount) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, patient_id, technician_id, image_path, image_name, JSON.stringify(report_data), payment_amount]
      );
      logger.info(`Medical report created with ID: ${id}`);
      return true;
    } catch (error) {
      logger.error('Error creating medical report:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  async getMedicalReportsByPatientId(patientId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT mr.*, p.patient_id, u.first_name as patient_name FROM medical_reports mr JOIN patients p ON mr.patient_id = p.id JOIN users u ON p.user_id = u.id WHERE p.id = ? ORDER BY mr.created_at DESC',
        [patientId]
      );
      return rows.map(row => ({
        ...row,
        report_data: JSON.parse(row.report_data || '{}')
      }));
    } catch (error) {
      logger.error('Error fetching medical reports by patient ID:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  async getAllMedicalReports(limit = 100) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT mr.*, p.patient_id, u.first_name as patient_name, u.last_name as patient_last_name FROM medical_reports mr JOIN patients p ON mr.patient_id = p.id JOIN users u ON p.user_id = u.id ORDER BY mr.created_at DESC LIMIT ?',
        [limit]
      );
      return rows.map(row => ({
        ...row,
        report_data: JSON.parse(row.report_data || '{}'),
        patient_full_name: `${row.patient_name} ${row.patient_last_name}`
      }));
    } catch (error) {
      logger.error('Error fetching all medical reports:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  async getMedicalReportById(reportId) {
    const connection = await pool.getConnection();
    try {
      const [rows] = await connection.execute(
        'SELECT mr.*, p.patient_id, u.first_name as patient_name, u.last_name as patient_last_name FROM medical_reports mr JOIN patients p ON mr.patient_id = p.id JOIN users u ON p.user_id = u.id WHERE mr.id = ?',
        [reportId]
      );
      if (rows.length === 0) {
        return null;
      }
      const row = rows[0];
      return {
        ...row,
        report_data: JSON.parse(row.report_data || '{}'),
        patient_full_name: `${row.patient_name} ${row.patient_last_name}`
      };
    } catch (error) {
      logger.error('Error fetching medical report by ID:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  },

  async updatePaymentStatus(reportId, status) {
    const connection = await pool.getConnection();
    try {
      await connection.execute(
        'UPDATE medical_reports SET payment_status = ? WHERE id = ?',
        [status, reportId]
      );
      logger.info(`Payment status updated for report ID: ${reportId}`);
      return true;
    } catch (error) {
      logger.error('Error updating payment status:', error.message);
      throw error;
    } finally {
      connection.release();
    }
  }
};

module.exports = {
  pool,
  testConnection,
  initializeTables,
  db
};