import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import ReportChatbot from './ReportChatbot';
import { 
  DocumentTextIcon, 
  CreditCardIcon, 
  ChatBubbleLeftRightIcon,
  EyeIcon,
  ClockIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';

const PatientDashboard = ({ darkMode }) => {
  const { user, patient } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatbotReportId, setChatbotReportId] = useState(null);
  
  // New state for treatments
  const [treatments, setTreatments] = useState([]);
  const [treatmentsLoading, setTreatmentsLoading] = useState(true);
  const [selectedTreatment, setSelectedTreatment] = useState(null);
  const [activeTab, setActiveTab] = useState('reports'); // 'reports' or 'treatments'

  useEffect(() => {
    fetchReports();
    fetchTreatments();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await axios.get('/api/patient/reports');
      setReports(response.data.reports || []);
    } catch (error) {
      console.error('Error fetching reports:', error);
      toast.error('Failed to fetch reports');
    } finally {
      setLoading(false);
    }
  };

  const fetchTreatments = async () => {
    try {
      const response = await axios.get(`/api/treatments/patient/${patient?.patient_id}`);
      setTreatments(response.data.treatments || []);
    } catch (error) {
      console.error('Error fetching treatments:', error);
      toast.error('Failed to fetch treatments');
    } finally {
      setTreatmentsLoading(false);
    }
  };

  const handlePayment = async (reportId) => {
    setPaymentLoading(true);
    try {
      await axios.post(`/api/payment/${reportId}`, {
        amount: 50.00, // Fixed amount for now
        payment_method: 'card'
      });
      toast.success('Payment successful! You can now view your report.');
      fetchReports(); // Refresh reports
      setShowPaymentModal(false);
    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Payment failed. Please try again.');
    } finally {
      setPaymentLoading(false);
    }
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

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: ClockIcon, text: 'Pending' },
      completed: { color: 'bg-green-100 text-green-800', icon: CheckCircleIcon, text: 'Completed' },
      paid: { color: 'bg-blue-100 text-blue-800', icon: CheckCircleIcon, text: 'Paid' }
    };
    
    const config = statusConfig[status] || statusConfig.pending;
    const IconComponent = config.icon;
    
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        <IconComponent className="w-3 h-3 mr-1" />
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
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className={`text-3xl font-bold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            Welcome, {user?.first_name}!
          </h1>
          <p className={`text-lg ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Patient ID: <span className="font-mono font-semibold text-medical-500">{patient?.patient_id}</span>
          </p>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`mb-8 p-1 rounded-lg border ${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'}`}
        >
          <div className="flex">
            <button
              onClick={() => setActiveTab('reports')}
              className={`flex-1 px-6 py-3 rounded-md font-medium transition-all ${
                activeTab === 'reports'
                  ? darkMode
                    ? 'bg-gray-700 text-white shadow-sm'
                    : 'bg-white text-gray-900 shadow-sm'
                  : darkMode
                    ? 'text-gray-400 hover:text-gray-300'
                    : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <DocumentTextIcon className="w-5 h-5 inline mr-2" />
              X-Ray Reports
            </button>
            <button
              onClick={() => setActiveTab('treatments')}
              className={`flex-1 px-6 py-3 rounded-md font-medium transition-all ${
                activeTab === 'treatments'
                  ? darkMode
                    ? 'bg-gray-700 text-white shadow-sm'
                    : 'bg-white text-gray-900 shadow-sm'
                  : darkMode
                    ? 'text-gray-400 hover:text-gray-300'
                    : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <CreditCardIcon className="w-5 h-5 inline mr-2" />
              Treatments
            </button>
          </div>
        </motion.div>

        {/* Reports Grid */}
        {activeTab === 'reports' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
          {reports.length === 0 ? (
            <div className={`col-span-full text-center py-12 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              <DocumentTextIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-xl">No reports available yet</p>
              <p className="mt-2">Your X-ray reports will appear here once processed</p>
            </div>
          ) : (
            reports.map((report) => (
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
                  <div>
                    <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      X-Ray Report
                    </h3>
                    <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {new Date(report.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {getStatusBadge(report.payment_status)}
                </div>

                <div className="space-y-3">
                  {report.payment_status === 'paid' ? (
                    <>
                      <button
                        onClick={() => viewReport(report.id)}
                        className="w-full flex items-center justify-center px-4 py-2 bg-medical-500 text-white rounded-lg hover:bg-medical-600 transition-colors"
                      >
                        <EyeIcon className="w-4 h-4 mr-2" />
                        View Report
                      </button>
                      <button
                        onClick={() => {
                          setChatbotReportId(report.id);
                          setShowChatbot(true);
                        }}
                        className="w-full flex items-center justify-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                      >
                        <ChatBubbleLeftRightIcon className="w-4 h-4 mr-2" />
                        Ask Questions
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => {
                        setSelectedReport(report);
                        setShowPaymentModal(true);
                      }}
                      className="w-full flex items-center justify-center px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                    >
                      <CreditCardIcon className="w-4 h-4 mr-2" />
                      Pay to View ($50)
                    </button>
                  )}
                </div>
              </motion.div>
            ))
          )}
          </motion.div>
        )}

        {/* Treatments Grid */}
        {activeTab === 'treatments' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {treatmentsLoading ? (
              <div className="col-span-full flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-medical-500"></div>
              </div>
            ) : treatments.length === 0 ? (
              <div className={`col-span-full text-center py-12 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                <CreditCardIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-xl">No treatments available yet</p>
                <p className="mt-2">Your treatment records will appear here once added by doctors</p>
              </div>
            ) : (
              treatments.map((treatment) => (
                <motion.div
                  key={treatment.id}
                  whileHover={{ scale: 1.02 }}
                  className={`p-6 rounded-xl shadow-lg border transition-all duration-300 ${
                    darkMode 
                      ? 'bg-gray-800 border-gray-700 hover:bg-gray-750' 
                      : 'bg-white border-gray-200 hover:shadow-xl'
                  }`}
                >
                  <div className="mb-4">
                    <h3 className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      {treatment.diagnosis}
                    </h3>
                    <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Dr. {treatment.doctor_name} • {new Date(treatment.created_at).toLocaleDateString()}
                    </p>
                  </div>

                  <div className={`space-y-2 text-sm ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    <div>
                      <span className="font-medium">Treatment:</span>
                      <p className="mt-1">{treatment.treatment}</p>
                    </div>
                    {treatment.medication && (
                      <div>
                        <span className="font-medium">Medication:</span>
                        <p className="mt-1">{treatment.medication}</p>
                      </div>
                    )}
                    {treatment.notes && (
                      <div>
                        <span className="font-medium">Notes:</span>
                        <p className="mt-1">{treatment.notes}</p>
                      </div>
                    )}
                    {treatment.follow_up_date && (
                      <div>
                        <span className="font-medium">Follow-up:</span>
                        <p className="mt-1">{new Date(treatment.follow_up_date).toLocaleDateString()}</p>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => setSelectedTreatment(treatment)}
                    className="w-full mt-4 flex items-center justify-center px-4 py-2 bg-medical-500 text-white rounded-lg hover:bg-medical-600 transition-colors"
                  >
                    <EyeIcon className="w-4 h-4 mr-2" />
                    View Details
                  </button>
                </motion.div>
              ))
            )}
          </motion.div>
        )}

        {/* Payment Modal */}
        {showPaymentModal && selectedReport && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-6 rounded-xl max-w-md w-full mx-4 ${
                darkMode ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <h3 className={`text-xl font-bold mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Payment Required
              </h3>
              <p className={`mb-6 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                To view your X-ray report and access the AI chatbot, please complete the payment of $50.
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowPaymentModal(false)}
                  className={`flex-1 px-4 py-2 rounded-lg border ${
                    darkMode 
                      ? 'border-gray-600 text-gray-300 hover:bg-gray-700' 
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handlePayment(selectedReport.id)}
                  disabled={paymentLoading}
                  className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50"
                >
                  {paymentLoading ? 'Processing...' : 'Pay Now'}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Report View Modal */}
        {selectedReport && !showPaymentModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-6 rounded-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto ${
                darkMode ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  X-Ray Analysis Report
                </h3>
                <button
                  onClick={() => setSelectedReport(null)}
                  className={`text-2xl ${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  ×
                </button>
              </div>
              
              <div className={`prose max-w-none ${darkMode ? 'prose-invert' : ''}`}>
                <div className="whitespace-pre-wrap">{selectedReport.analysis}</div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Treatment Details Modal */}
        {selectedTreatment && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`p-6 rounded-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto ${
                darkMode ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className={`text-2xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  Treatment Details
                </h3>
                <button
                  onClick={() => setSelectedTreatment(null)}
                  className={`text-2xl ${darkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  ×
                </button>
              </div>
              
              <div className={`space-y-4 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                <div>
                  <h4 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    Diagnosis
                  </h4>
                  <p className="text-base">{selectedTreatment.diagnosis}</p>
                </div>
                
                <div>
                  <h4 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    Treatment Plan
                  </h4>
                  <p className="text-base whitespace-pre-wrap">{selectedTreatment.treatment}</p>
                </div>
                
                {selectedTreatment.medication && (
                  <div>
                    <h4 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      Prescribed Medication
                    </h4>
                    <p className="text-base whitespace-pre-wrap">{selectedTreatment.medication}</p>
                  </div>
                )}
                
                {selectedTreatment.notes && (
                  <div>
                    <h4 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      Additional Notes
                    </h4>
                    <p className="text-base whitespace-pre-wrap">{selectedTreatment.notes}</p>
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div>
                    <h4 className={`text-sm font-semibold mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Doctor
                    </h4>
                    <p className="text-base">Dr. {selectedTreatment.doctor_name}</p>
                  </div>
                  
                  <div>
                    <h4 className={`text-sm font-semibold mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Date
                    </h4>
                    <p className="text-base">{new Date(selectedTreatment.created_at).toLocaleDateString()}</p>
                  </div>
                  
                  {selectedTreatment.follow_up_date && (
                    <div className="md:col-span-2">
                      <h4 className={`text-sm font-semibold mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                        Follow-up Appointment
                      </h4>
                      <p className="text-base">{new Date(selectedTreatment.follow_up_date).toLocaleDateString()}</p>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="mt-6 flex justify-end">
                <button
                  onClick={() => setSelectedTreatment(null)}
                  className="px-6 py-2 bg-medical-500 text-white rounded-lg hover:bg-medical-600 transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Report Chatbot */}
        {showChatbot && chatbotReportId && (
          <ReportChatbot
            reportId={chatbotReportId}
            darkMode={darkMode}
            onClose={() => {
              setShowChatbot(false);
              setChatbotReportId(null);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;