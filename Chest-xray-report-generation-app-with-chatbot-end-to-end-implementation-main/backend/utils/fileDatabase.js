const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Database file paths
const DB_DIR = path.join(__dirname, '..', 'data');
const CHAT_HISTORY_FILE = path.join(DB_DIR, 'chat_history.json');
const MEDICAL_ANALYSES_FILE = path.join(DB_DIR, 'medical_analyses.json');

// Ensure database directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Initialize database files if they don't exist
if (!fs.existsSync(CHAT_HISTORY_FILE)) {
  fs.writeFileSync(CHAT_HISTORY_FILE, JSON.stringify([]));
}

if (!fs.existsSync(MEDICAL_ANALYSES_FILE)) {
  fs.writeFileSync(MEDICAL_ANALYSES_FILE, JSON.stringify([]));
}

// Helper functions to read/write JSON files
function readJsonFile(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error.message);
    return [];
  }
}

function writeJsonFile(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error.message);
    return false;
  }
}

// Chat history functions
function saveChatMessage(sessionId, message, response) {
  const chatHistory = readJsonFile(CHAT_HISTORY_FILE);
  const chatEntry = {
    id: uuidv4(),
    sessionId,
    message,
    response,
    timestamp: new Date().toISOString()
  };
  
  chatHistory.push(chatEntry);
  return writeJsonFile(CHAT_HISTORY_FILE, chatHistory);
}

function getChatHistory(sessionId, limit = 50) {
  const chatHistory = readJsonFile(CHAT_HISTORY_FILE);
  return chatHistory
    .filter(entry => entry.sessionId === sessionId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit)
    .reverse();
}

// Medical analysis functions
function saveMedicalAnalysis(analysisData) {
  const analyses = readJsonFile(MEDICAL_ANALYSES_FILE);
  const analysis = {
    id: uuidv4(),
    ...analysisData,
    timestamp: new Date().toISOString()
  };
  
  analyses.push(analysis);
  const success = writeJsonFile(MEDICAL_ANALYSES_FILE, analyses);
  return success ? analysis : null;
}

function getMedicalAnalyses(limit = 100) {
  const analyses = readJsonFile(MEDICAL_ANALYSES_FILE);
  return analyses
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
}

function getMedicalAnalysisById(id) {
  const analyses = readJsonFile(MEDICAL_ANALYSES_FILE);
  return analyses.find(analysis => analysis.id === id);
}

// Export functions
module.exports = {
  saveChatMessage,
  getChatHistory,
  saveMedicalAnalysis,
  getMedicalAnalyses,
  getMedicalAnalysisById
};