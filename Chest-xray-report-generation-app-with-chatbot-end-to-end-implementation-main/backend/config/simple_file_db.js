const simpleDB = require('../simple_file_db');

// Wrapper to match the database interface
const testConnection = async () => {
  console.log('✅ File-based database initialized');
  return true;
};

const initializeTables = async () => {
  console.log('✅ File-based tables initialized');
  return true;
};

const db = simpleDB;

module.exports = {
  testConnection,
  initializeTables,
  db
};