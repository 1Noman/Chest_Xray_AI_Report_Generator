const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Simple file-based database for testing
class SimpleFileDB {
  constructor() {
    this.dataDir = path.join(__dirname, 'data');
    this.usersFile = path.join(this.dataDir, 'users.json');
    this.patientsFile = path.join(this.dataDir, 'patients.json');
    this.reportsFile = path.join(this.dataDir, 'medical_reports.json');
    
    // Ensure data directory exists
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    
    // Initialize files if they don't exist
    this.initializeFiles();
  }
  
  initializeFiles() {
    if (!fs.existsSync(this.usersFile)) {
      const defaultUsers = [
        {
          id: uuidv4(),
          email: 'tech@test.com',
          password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password123
          first_name: 'Test',
          last_name: 'Technician',
          role: 'medical_technician'
        },
        {
          id: uuidv4(),
          email: 'doctor@test.com',
          password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password123
          first_name: 'Test',
          last_name: 'Doctor',
          role: 'doctor'
        },
        {
          id: 'patient-user-id-1',
          email: 'patient@test.com',
          password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password123
          first_name: 'Test',
          last_name: 'Patient',
          role: 'patient'
        }
      ];
      fs.writeFileSync(this.usersFile, JSON.stringify(defaultUsers, null, 2));
    }
    
    if (!fs.existsSync(this.patientsFile)) {
      const defaultPatients = [
        {
          id: 'patient-id-1',
          user_id: 'patient-user-id-1',
          patient_id: 'P167863300',
          first_name: 'Test',
          last_name: 'Patient',
          date_of_birth: '1990-01-01',
          gender: 'male',
          address: '123 Test St',
          emergency_contact: '555-0123',
          medical_history: 'None'
        }
      ];
      fs.writeFileSync(this.patientsFile, JSON.stringify(defaultPatients, null, 2));
    }
    
    if (!fs.existsSync(this.reportsFile)) {
      fs.writeFileSync(this.reportsFile, JSON.stringify([], null, 2));
    }
  }
  
  // User operations
  async getUserByEmail(email) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    return users.find(user => user.email === email);
  }
  
  async getUserById(id) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    return users.find(user => user.id === id);
  }

  async createUser(userData) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    users.push(userData);
    fs.writeFileSync(this.usersFile, JSON.stringify(users, null, 2));
    return userData;
  }

  async updateUserVerificationToken(userId, verificationToken, verificationTokenExpiry) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    const userIndex = users.findIndex(user => user.id === userId);
    if (userIndex !== -1) {
      users[userIndex].verification_token = verificationToken;
      users[userIndex].verification_token_expiry = verificationTokenExpiry.toISOString();
      users[userIndex].is_verified = false;
      fs.writeFileSync(this.usersFile, JSON.stringify(users, null, 2));
    }
    return users[userIndex];
  }

  async getUserByVerificationToken(verificationToken) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    return users.find(user => user.verification_token === verificationToken);
  }

  async verifyUser(userId) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    const userIndex = users.findIndex(user => user.id === userId);
    if (userIndex !== -1) {
      users[userIndex].is_verified = true;
      delete users[userIndex].verification_token;
      delete users[userIndex].verification_token_expiry;
      fs.writeFileSync(this.usersFile, JSON.stringify(users, null, 2));
    }
    return users[userIndex];
  }

  async updateUserResetToken(userId, resetToken, resetTokenExpiry) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    const userIndex = users.findIndex(user => user.id === userId);
    if (userIndex !== -1) {
      users[userIndex].reset_token = resetToken;
      users[userIndex].reset_token_expiry = resetTokenExpiry.toISOString();
      fs.writeFileSync(this.usersFile, JSON.stringify(users, null, 2));
    }
    return users[userIndex];
  }

  async getUserByResetToken(resetToken) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    return users.find(user => user.reset_token === resetToken);
  }

  async updateUserPassword(userId, hashedPassword) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    const userIndex = users.findIndex(user => user.id === userId);
    if (userIndex !== -1) {
      users[userIndex].password = hashedPassword;
      fs.writeFileSync(this.usersFile, JSON.stringify(users, null, 2));
    }
    return users[userIndex];
  }

  async clearUserResetToken(userId) {
    const users = JSON.parse(fs.readFileSync(this.usersFile, 'utf8'));
    const userIndex = users.findIndex(user => user.id === userId);
    if (userIndex !== -1) {
      delete users[userIndex].reset_token;
      delete users[userIndex].reset_token_expiry;
      fs.writeFileSync(this.usersFile, JSON.stringify(users, null, 2));
    }
    return users[userIndex];
  }
  
  // Patient operations
  async getPatientByUserId(userId) {
    const patients = JSON.parse(fs.readFileSync(this.patientsFile, 'utf8'));
    return patients.find(patient => patient.user_id === userId);
  }
  
  async getPatientByPatientId(patientId) {
    const patients = JSON.parse(fs.readFileSync(this.patientsFile, 'utf8'));
    return patients.find(patient => patient.patient_id === patientId);
  }

  async createPatient(patientData) {
    const patients = JSON.parse(fs.readFileSync(this.patientsFile, 'utf8'));
    patients.push(patientData);
    fs.writeFileSync(this.patientsFile, JSON.stringify(patients, null, 2));
    return patientData;
  }

  async getAllPatients() {
    const patients = JSON.parse(fs.readFileSync(this.patientsFile, 'utf8'));
    return patients;
  }
  
  // Medical reports operations
  async createMedicalReport(reportData) {
    const reports = JSON.parse(fs.readFileSync(this.reportsFile, 'utf8'));
    const newReport = {
      ...reportData,
      created_at: new Date().toISOString(),
      payment_status: 'pending'
    };
    reports.push(newReport);
    fs.writeFileSync(this.reportsFile, JSON.stringify(reports, null, 2));
    return newReport;
  }
  
  async getMedicalReportsByPatientId(patientId) {
    const reports = JSON.parse(fs.readFileSync(this.reportsFile, 'utf8'));
    return reports.filter(report => report.patient_id === patientId);
  }
  
  async getAllMedicalReports(limit = 100) {
    const reports = JSON.parse(fs.readFileSync(this.reportsFile, 'utf8'));
    return reports.slice(0, limit);
  }
  
  async getMedicalReportById(reportId) {
    const reports = JSON.parse(fs.readFileSync(this.reportsFile, 'utf8'));
    return reports.find(report => report.id === reportId);
  }
  
  async updatePaymentStatus(reportId, status) {
    const reports = JSON.parse(fs.readFileSync(this.reportsFile, 'utf8'));
    const reportIndex = reports.findIndex(report => report.id === reportId);
    if (reportIndex !== -1) {
      reports[reportIndex].payment_status = status;
      fs.writeFileSync(this.reportsFile, JSON.stringify(reports, null, 2));
    }
  }
  
  // Placeholder methods for compatibility
  async saveXrayReport() {
    // This is handled by createMedicalReport now
    return true;
  }

  async createTreatment(treatmentData) {
    const treatmentsFile = path.join(this.dataDir, 'treatments.json');
    let treatments = [];
    
    if (fs.existsSync(treatmentsFile)) {
      treatments = JSON.parse(fs.readFileSync(treatmentsFile, 'utf8'));
    }
    
    treatments.push(treatmentData);
    fs.writeFileSync(treatmentsFile, JSON.stringify(treatments, null, 2));
    return treatmentData;
  }

  async getTreatmentsByPatientId(patientId) {
    const treatmentsFile = path.join(this.dataDir, 'treatments.json');
    
    if (!fs.existsSync(treatmentsFile)) {
      return [];
    }
    
    const treatments = JSON.parse(fs.readFileSync(treatmentsFile, 'utf8'));
    return treatments.filter(treatment => treatment.patient_id === patientId);
  }

  async createPayment(paymentData) {
    const paymentsFile = path.join(this.dataDir, 'payments.json');
    let payments = [];
    
    if (fs.existsSync(paymentsFile)) {
      payments = JSON.parse(fs.readFileSync(paymentsFile, 'utf8'));
    }
    
    payments.push(paymentData);
    fs.writeFileSync(paymentsFile, JSON.stringify(payments, null, 2));
    return paymentData;
  }
}

module.exports = new SimpleFileDB();