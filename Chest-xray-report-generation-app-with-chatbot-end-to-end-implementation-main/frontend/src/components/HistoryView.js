import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import './HistoryView.css';

const HistoryView = ({ isOpen, onClose, darkMode }) => {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchAnalyses();
    }
  }, [isOpen]);

  const fetchAnalyses = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/medical-analyses');
      setAnalyses(response.data.analyses || []);
    } catch (error) {
      console.error('Error fetching analyses:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const viewAnalysis = (analysis) => {
    setSelectedAnalysis(analysis);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className={`history-overlay ${darkMode ? 'dark' : ''}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className={`history-modal ${darkMode ? 'dark' : ''}`}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="history-header">
            <h2>Medical Analysis History</h2>
            <button className="close-btn" onClick={onClose}>
              ×
            </button>
          </div>

          {selectedAnalysis ? (
            <div className="analysis-detail">
              <button 
                className="back-btn"
                onClick={() => setSelectedAnalysis(null)}
              >
                ← Back to List
              </button>
              
              <div className="analysis-content">
                <h3>Analysis Details</h3>
                <p><strong>Date:</strong> {formatDate(selectedAnalysis.timestamp)}</p>
                <p><strong>Image:</strong> {selectedAnalysis.imageName}</p>
                
                {selectedAnalysis.patientInfo && (
                  <div className="patient-info">
                    <h4>Patient Information</h4>
                    <p><strong>Name:</strong> {selectedAnalysis.patientInfo.name}</p>
                    <p><strong>Age:</strong> {selectedAnalysis.patientInfo.age}</p>
                    <p><strong>Gender:</strong> {selectedAnalysis.patientInfo.gender}</p>
                  </div>
                )}
                
                <div className="analysis-report">
                  <h4>Analysis Report</h4>
                  <div className="report-content">
                    {selectedAnalysis.analysis.report || 'No report available'}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="history-content">
              {loading ? (
                <div className="loading">Loading analyses...</div>
              ) : analyses.length === 0 ? (
                <div className="no-data">No medical analyses found</div>
              ) : (
                <div className="analyses-list">
                  {analyses.map((analysis) => (
                    <motion.div
                      key={analysis.id}
                      className="analysis-item"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => viewAnalysis(analysis)}
                    >
                      <div className="analysis-info">
                        <h4>{analysis.imageName}</h4>
                        <p className="analysis-date">{formatDate(analysis.timestamp)}</p>
                        {analysis.patientInfo && (
                          <p className="patient-name">Patient: {analysis.patientInfo.name}</p>
                        )}
                      </div>
                      <div className="analysis-preview">
                        {analysis.analysis.report ? 
                          analysis.analysis.report.substring(0, 100) + '...' : 
                          'No preview available'
                        }
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default HistoryView;