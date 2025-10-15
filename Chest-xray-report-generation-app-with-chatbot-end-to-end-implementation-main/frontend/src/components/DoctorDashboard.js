import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  MagnifyingGlassIcon,
  DocumentTextIcon,
  UserIcon,
  CalendarIcon,
  EyeIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';

const DoctorDashboard = ({ darkMode }) => {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  
  // New state for patient management and treatments
  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [patientSearchTerm, setPatientSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showTreatmentForm, setShowTreatmentForm] = useState(false);
  const [treatmentData, setTreatmentData] = useState({
    diagnosis: '',
    treatment: '',
    medication: '',
    notes: '',
    followUpDate: ''
  });

  useEffect(() => {
    fetchReports();
    fetchPatients();
  }, []);

  useEffect(() => {
    filterReports();
  }, [reports, searchTerm, statusFilter]);

  useEffect(() => {
    filterPatients();
  }, [patients, patientSearchTerm]);

  const fetchReports = async () => {
    try {
      const response = await axios.get('/api/doctor/reports');
      setReports(response.data.reports || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
      toast.error('Failed to fetch reports');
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
      toast.error('Failed to fetch patients');
    }
  };

  const filterPatients = () => {
    let filtered = patients;
    if (patientSearchTerm) {
      filtered = filtered.filter(patient => 
        patient.id?.toLowerCase().includes(patientSearchTerm.toLowerCase()) ||
        patient.first_name?.toLowerCase().includes(patientSearchTerm.toLowerCase()) ||
        patient.last_name?.toLowerCase().includes(patientSearchTerm.toLowerCase()) ||
        `${patient.first_name} ${patient.last_name}`.toLowerCase().includes(patientSearchTerm.toLowerCase())
      );
    }
    setFilteredPatients(filtered);
  };

  const selectPatient = (patient) => {
    setSelectedPatient(patient);
    setShowTreatmentForm(true);
  };

  const handleTreatmentSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPatient) return;

    try {
      const response = await axios.post('/api/treatments', {
        patient_id: selectedPatient.id,
        doctor_id: user.id,
        ...treatmentData
      });

      toast.success('Treatment record added successfully!');
      setShowTreatmentForm(false);
      setTreatmentData({
        diagnosis: '',
        treatment: '',
        medication: '',
        notes: '',
        followUpDate: ''
      });
      setSelectedPatient(null);
    } catch (error) {
      console.error('Error adding treatment:', error);
      toast.error('Failed to add treatment record');
    }
  };

  const filterReports = () => {
    let filtered = reports;

    // Filter by search term (patient ID or name)
    if (searchTerm) {
      filtered = filtered.filter(report => 
        report.patient_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.patient_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(report => report.status === statusFilter);
    }

    setFilteredReports(filtered);
  };

  const viewReport = async (reportId) => {
    try {
      const response = await axios.get(`/api/report/${reportId}`);
      setSelectedReport(response.data.report);
    } catch (error) {
      console.error('Error viewing report:', error);
      toast.error('Failed to load report');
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

  const getPaymentStatusBadge = (paymentStatus) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', text: 'Payment Pending' },
      paid: { color: 'bg-green-100 text-green-800', text: 'Paid' },
      failed: { color: 'bg-red-100 text-red-800', text: 'Payment Failed' }
    };
    
    const config = statusConfig[paymentStatus] || statusConfig.pending;
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.text}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-500"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 ${darkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className={`text-3xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Doctor Dashboard
          </h1>
          <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Welcome, Dr. {user?.first_name}! Review patient X-ray reports and analyses.
          </p>
        </motion.div>

        {/* Patient Search Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`p-6 rounded-xl shadow-lg border mb-8 ${
            darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}
        >
          <h2 className={`text-xl font-semibold mb-6 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Patient Management
          </h2>

          {/* Patient Search */}
          <div className="mb-6">
            <div className="relative">
              <MagnifyingGlassIcon className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                darkMode ? 'text-gray-400' : 'text-gray-500'
              }`} />
              <input
                type="text"
                value={patientSearchTerm}
                onChange={(e) => setPatientSearchTerm(e.target.value)}
                placeholder="Search patients by ID or Name..."
                className={`w-full pl-10 pr-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                  darkMode 
                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                }`}
              />
            </div>
          </div>

          {/* Patient List */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-64 overflow-y-auto mb-6">
            {filteredPatients.length > 0 ? (
              filteredPatients.map((patient) => (
                <div
                  key={patient.id}
                  onClick={() => selectPatient(patient)}
                  className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                    darkMode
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
                {patientSearchTerm ? 'No patients found matching your search.' : 'No patients registered yet.'}
              </div>
            )}
          </div>
        </motion.div>

        {/* Treatment Form Modal */}
        {showTreatmentForm && selectedPatient && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowTreatmentForm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-xl shadow-xl ${
                darkMode ? 'bg-gray-800' : 'bg-white'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h3 className={`text-xl font-semibold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  Add Treatment for {selectedPatient.first_name} {selectedPatient.last_name}
                </h3>
                <p className={`text-sm mb-6 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                  Patient ID: {selectedPatient.id}
                </p>

                <form onSubmit={handleTreatmentSubmit} className="space-y-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Diagnosis *
                    </label>
                    <input
                      type="text"
                      value={treatmentData.diagnosis}
                      onChange={(e) => setTreatmentData({...treatmentData, diagnosis: e.target.value})}
                      required
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                        darkMode 
                          ? 'bg-gray-700 border-gray-600 text-white' 
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Treatment Plan *
                    </label>
                    <textarea
                      value={treatmentData.treatment}
                      onChange={(e) => setTreatmentData({...treatmentData, treatment: e.target.value})}
                      required
                      rows={3}
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                        darkMode 
                          ? 'bg-gray-700 border-gray-600 text-white' 
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Medication
                    </label>
                    <input
                      type="text"
                      value={treatmentData.medication}
                      onChange={(e) => setTreatmentData({...treatmentData, medication: e.target.value})}
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                        darkMode 
                          ? 'bg-gray-700 border-gray-600 text-white' 
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Notes
                    </label>
                    <textarea
                      value={treatmentData.notes}
                      onChange={(e) => setTreatmentData({...treatmentData, notes: e.target.value})}
                      rows={3}
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                        darkMode 
                          ? 'bg-gray-700 border-gray-600 text-white' 
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                      Follow-up Date
                    </label>
                    <input
                      type="date"
                      value={treatmentData.followUpDate}
                      onChange={(e) => setTreatmentData({...treatmentData, followUpDate: e.target.value})}
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                        darkMode 
                          ? 'bg-gray-700 border-gray-600 text-white' 
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                    />
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button
                      type="submit"
                      className="flex-1 bg-medical-500 hover:bg-medical-600 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                    >
                      Add Treatment
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTreatmentForm(false)}
                      className={`flex-1 px-6 py-3 rounded-lg font-medium transition-colors ${
                        darkMode
                          ? 'bg-gray-600 hover:bg-gray-700 text-white'
                          : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                      }`}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Search and Filter Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`p-6 rounded-xl shadow-lg border mb-8 ${
            darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}
        >
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search Input */}
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 ${
                  darkMode ? 'text-gray-400' : 'text-gray-500'
                }`} />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by Patient ID or Name..."
                  className={`w-full pl-10 pr-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                    darkMode 
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' 
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  }`}
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="md:w-48">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                  darkMode 
                    ? 'bg-gray-700 border-gray-600 text-white' 
                    : 'bg-white border-gray-300 text-gray-900'
                }`}
              >
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="processing">Processing</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>
        </motion.div>

        {/* Reports Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {filteredReports.length === 0 ? (
            <div className={`col-span-full text-center py-12 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <DocumentTextIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-xl">
                {searchTerm || statusFilter !== 'all' ? 'No reports match your search' : 'No reports available'}
              </p>
              <p className="mt-2">
                {searchTerm || statusFilter !== 'all' ? 'Try adjusting your search criteria' : 'Reports will appear here once patients upload X-rays'}
              </p>
            </div>
          ) : (
            filteredReports.map((report) => (
              <motion.div
                key={report.id}
                whileHover={{ scale: 1.02 }}
                className={`p-6 rounded-xl shadow-lg border transition-all duration-300 ${
                  darkMode 
                    ? 'bg-gray-800 border-gray-700 hover:bg-gray-750' 
                    : 'bg-white border-gray-200 hover:shadow-xl'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(report.status)}
                    <div>
                      <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                        {report.patient_name || 'Unknown Patient'}
                      </h3>
                      <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        ID: {report.patient_id}
                      </p>
                    </div>
                  </div>
                  {getPaymentStatusBadge(report.payment_status)}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-sm">
                    <CalendarIcon className={`w-4 h-4 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-600'}>
                      {new Date(report.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 text-sm">
                    <UserIcon className={`w-4 h-4 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`} />
                    <span className={darkMode ? 'text-gray-300' : 'text-gray-600'}>
                      {getStatusText(report.status)}
                    </span>
                  </div>

                  {report.status === 'completed' && (
                    <button
                      onClick={() => viewReport(report.id)}
                      className="w-full flex items-center justify-center px-4 py-2 bg-medical-500 text-white rounded-lg hover:bg-medical-600 transition-colors"
                    >
                      <EyeIcon className="w-4 h-4 mr-2" />
                      View Report
                    </button>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </motion.div>

        {/* Report View Modal */}
        {selectedReport && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-6 rounded-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto ${
                darkMode ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    X-Ray Analysis Report
                  </h3>
                  <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Patient ID: <span className="font-mono font-semibold text-medical-500">{selectedReport.patient_id}</span>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedReport(null)}
                  className={`text-2xl ${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  ×
                </button>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                {/* X-Ray Image */}
                {selectedReport.image_path && (
                  <div>
                    <h4 className={`text-lg font-semibold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      X-Ray Image
                    </h4>
                    <img
                      src={selectedReport.image_path}
                      alt="X-Ray"
                      className="w-full rounded-lg shadow-md"
                    />
                  </div>
                )}
                
                {/* Analysis Report */}
                <div>
                  <h4 className={`text-lg font-semibold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    AI Analysis
                  </h4>
                  <div className={`prose max-w-none ${darkMode ? 'prose-invert' : ''}`}>
                    <div className="whitespace-pre-wrap text-sm">{selectedReport.analysis}</div>
                  </div>
                </div>
              </div>
              
              {/* Report Metadata */}
              <div className={`mt-6 pt-6 border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <div className="grid md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className={`font-medium ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Created:</span>
                    <p className={darkMode ? 'text-white' : 'text-gray-900'}>
                      {new Date(selectedReport.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className={`font-medium ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Status:</span>
                    <p className={darkMode ? 'text-white' : 'text-gray-900'}>
                      {getStatusText(selectedReport.status)}
                    </p>
                  </div>
                  <div>
                    <span className={`font-medium ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Payment:</span>
                    <div className="mt-1">
                      {getPaymentStatusBadge(selectedReport.payment_status)}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorDashboard;