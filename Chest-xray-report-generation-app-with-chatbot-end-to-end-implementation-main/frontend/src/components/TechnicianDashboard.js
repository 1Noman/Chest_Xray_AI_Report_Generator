import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  CloudArrowUpIcon, 
  PhotoIcon, 
  DocumentTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const TechnicianDashboard = ({ darkMode }) => {
  const { user, token } = useAuth();

  // Debug authentication state
  useEffect(() => {
    console.log('TechnicianDashboard - User:', user);
    console.log('TechnicianDashboard - Token:', token ? 'Present' : 'Missing');
    console.log('TechnicianDashboard - Axios headers:', axios.defaults.headers.common);
  }, [user, token]);
  const [patientId, setPatientId] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadHistory, setUploadHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [patients, setPatients] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);

  useEffect(() => {
    fetchUploadHistory();
    fetchPatients();
  }, []);

  useEffect(() => {
    filterPatients();
  }, [patients, searchTerm]);

  const fetchUploadHistory = async () => {
    try {
      const response = await axios.get('/api/medical-analyses');
      setUploadHistory(response.data.analyses || []);
    } catch (error) {
      console.error('Error fetching upload history:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await axios.get('/api/patients');
      setPatients(response.data.patients || []);
    } catch (error) {
      console.error('Error fetching patients:', error);
      toast.error('Failed to load patients');
    }
  };

  const filterPatients = () => {
    if (!searchTerm) {
      setFilteredPatients(patients);
      return;
    }
    
    const filtered = patients.filter(patient => 
      patient.patient_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredPatients(filtered);
  };

  const selectPatient = (patient) => {
    setSelectedPatient(patient);
    setPatientId(patient.patient_id);
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        setSelectedFile(file);
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
      } else {
        toast.error('Please select a valid image file');
      }
    }
  };

  const testConnection = async () => {
    try {
      console.log('Testing API connection...');
      const response = await axios.get('/api/health');
      console.log('Health check response:', response.data);
      toast.success('API connection successful!');
    } catch (error) {
      console.error('API connection failed:', error);
      toast.error('API connection failed: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !patientId.trim()) {
      toast.error('Please select a file and enter patient ID');
      return;
    }

    console.log('=== UPLOAD DEBUG INFO ===');
    console.log('Selected file:', selectedFile);
    console.log('Patient ID:', patientId.trim());
    console.log('User:', user);
    console.log('Token present:', !!token);
    console.log('Axios headers:', axios.defaults.headers.common);

    // Check if user is authenticated
    if (!user) {
      toast.error('Please log in to upload X-rays');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('patientId', patientId.trim());
      formData.append('reportLength', 100);

      console.log('FormData contents:');
      for (let [key, value] of formData.entries()) {
        console.log(key, value);
      }

      console.log('Making request to /api/analyze...');
       const response = await axios.post('/api/analyze', formData, {
        headers: {
          // Don't set Content-Type manually for FormData - axios will set it automatically with boundary
          // 'Content-Type': 'multipart/form-data',
        },
      });

      console.log('Upload response:', response.data);
      toast.success('X-ray uploaded and analysis completed successfully!');
      
      // Reset form
      setSelectedFile(null);
      setPreviewUrl(null);
      setPatientId('');
      
      // Refresh upload history
      fetchUploadHistory();
      
    } catch (error) {
      console.error('=== UPLOAD ERROR ===');
      console.error('Error object:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);
      console.error('Error status:', error.response?.status);
      console.error('Error data:', error.response?.data);
      
      const errorMessage = error.response?.data?.error || error.message || 'Upload failed. Please try again.';
      toast.error(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <XCircleIcon className="w-5 h-5 text-red-500" />;
      default:
        return <ClockIcon className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'completed':
        return 'Analysis Complete';
      case 'failed':
        return 'Analysis Failed';
      default:
        return 'Processing';
    }
  };

  return (
    <div className={`min-h-screen p-6 ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className={`text-3xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Technician Dashboard
          </h1>
          <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Welcome, {user?.first_name}! Upload X-ray images for analysis.
          </p>
        </motion.div>

        {/* Patient List Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`mb-8 p-6 rounded-xl shadow-lg border ${
            darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}
        >
          <h2 className={`text-xl font-semibold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Registered Patients
          </h2>

          {/* Search Bar */}
          <div className="mb-6">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by Patient ID or Name..."
              className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                darkMode 
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
              }`}
            />
          </div>

          {/* Patient List */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
            {filteredPatients.length > 0 ? (
              filteredPatients.map((patient) => (
                <div
                  key={patient.id}
                  onClick={() => selectPatient(patient)}
                  className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                    selectedPatient?.id === patient.id
                      ? darkMode
                        ? 'bg-medical-900 border-medical-500'
                        : 'bg-medical-50 border-medical-500'
                      : darkMode
                        ? 'bg-gray-700 border-gray-600 hover:bg-gray-600'
                        : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  <div className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {patient.first_name} {patient.last_name}
                  </div>
                  <div className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    ID: {patient.id}
                  </div>
                  <div className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    Registered: {new Date(patient.created_at).toLocaleDateString()}
                  </div>
                </div>
              ))
            ) : (
              <div className={`col-span-full text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                {searchTerm ? 'No patients found matching your search.' : 'No patients registered yet.'}
              </div>
            )}
          </div>

          {selectedPatient && (
            <div className={`mt-4 p-4 rounded-lg border ${
              darkMode ? 'bg-gray-700 border-gray-600' : 'bg-blue-50 border-blue-200'
            }`}>
              <div className={`text-sm font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Selected Patient: {selectedPatient.first_name} {selectedPatient.last_name} (ID: {selectedPatient.id})
              </div>
            </div>
          )}
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Upload Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className={`p-6 rounded-xl shadow-lg border ${
              darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
          >
            <h2 className={`text-xl font-semibold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              Upload X-Ray Image
            </h2>

            {/* Patient ID Input */}
            <div className="mb-6">
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                Patient ID *
              </label>
              <input
                type="text"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                placeholder={selectedPatient ? `Selected: ${selectedPatient.id}` : "Enter patient ID or select from list above"}
                className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                  darkMode 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                }`}
              />
              {selectedPatient && (
                <p className={`text-xs mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                  Auto-filled from selected patient: {selectedPatient.first_name} {selectedPatient.last_name}
                </p>
              )}
            </div>

            {/* File Upload */}
            <div className="mb-6">
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                X-Ray Image *
              </label>
              <div
                className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                  darkMode 
                    ? 'border-gray-600 hover:border-gray-500 bg-gray-700' 
                    : 'border-gray-300 hover:border-gray-400 bg-gray-50'
                }`}
                onClick={() => document.getElementById('file-input').click()}
              >
                <input
                  id="file-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {previewUrl ? (
                  <div className="space-y-4">
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="max-h-48 mx-auto rounded-lg shadow-md"
                    />
                    <p className={`text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {selectedFile?.name}
                    </p>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                        setPreviewUrl(null);
                      }}
                      className="text-red-500 hover:text-red-600 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <PhotoIcon className={`w-12 h-12 mx-auto ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                    <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Click to select X-ray image
                    </p>
                    <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Supports JPG, PNG, DICOM formats
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Test Connection Button */}
            <button
              onClick={testConnection}
              className={`w-full flex items-center justify-center px-6 py-2 rounded-lg font-medium transition-colors mb-3 ${
                darkMode
                  ? 'bg-blue-600 hover:bg-blue-700 text-white'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              Test API Connection
            </button>

            {/* Upload Button */}
            <button
              onClick={handleUpload}
              disabled={uploading || !selectedFile || !patientId.trim()}
              className={`w-full flex items-center justify-center px-6 py-3 rounded-lg font-medium transition-colors ${
                uploading || !selectedFile || !patientId.trim()
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-medical-500 hover:bg-medical-600'
              } text-white`}
            >
              {uploading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Uploading & Analyzing...
                </>
              ) : (
                <>
                  <CloudArrowUpIcon className="w-5 h-5 mr-2" />
                  Upload X-Ray
                </>
              )}
            </button>
          </motion.div>

          {/* Upload History */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className={`p-6 rounded-xl shadow-lg border ${
              darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
          >
            <h2 className={`text-xl font-semibold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              Recent Uploads
            </h2>

            {loading ? (
              <div className="flex justify-center items-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-medical-500"></div>
              </div>
            ) : uploadHistory.length === 0 ? (
              <div className={`text-center py-8 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                <DocumentTextIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No uploads yet</p>
                <p className="text-sm mt-1">Your upload history will appear here</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {uploadHistory.slice(0, 10).map((upload) => (
                  <motion.div
                    key={upload.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 rounded-lg border ${
                      darkMode ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(upload.status)}
                          <span className={`font-medium ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                            Patient: {upload.patient_id || 'Unknown'}
                          </span>
                        </div>
                        <p className={`text-sm mt-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                          {getStatusText(upload.status)} • {new Date(upload.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default TechnicianDashboard;