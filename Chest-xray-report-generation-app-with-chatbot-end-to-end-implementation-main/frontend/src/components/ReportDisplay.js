import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  DocumentTextIcon, 
  UserIcon, 
  CalendarIcon, 
  EyeIcon,
  MagnifyingGlassIcon,
  ClipboardDocumentIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';

const ReportDisplay = ({ image, report, patientInfo, darkMode }) => {
  const [isImageExpanded, setIsImageExpanded] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

  const copyToClipboard = async () => {
    if (report) {
      try {
        await navigator.clipboard.writeText(report);
        setCopiedReport(true);
        toast.success('Report copied to clipboard!');
        setTimeout(() => setCopiedReport(false), 2000);
      } catch (err) {
        toast.error('Failed to copy report');
      }
    }
  };

  const downloadPDF = () => {
    if (report) {
      try {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 20;
        const maxWidth = pageWidth - 2 * margin;
        
        // Add title
        doc.setFontSize(18);
        doc.setFont(undefined, 'bold');
        doc.text('Chest X-Ray Medical Report', margin, 30);
        
        // Add patient info if available
        let yPosition = 50;
        if (patientInfo) {
          doc.setFontSize(12);
          doc.setFont(undefined, 'normal');
          if (patientInfo.name) {
            doc.text(`Patient: ${patientInfo.name}`, margin, yPosition);
            yPosition += 10;
          }
          if (patientInfo.age) {
            doc.text(`Age: ${patientInfo.age}`, margin, yPosition);
            yPosition += 10;
          }
          if (patientInfo.gender) {
            doc.text(`Gender: ${patientInfo.gender}`, margin, yPosition);
            yPosition += 10;
          }
        }
        
        // Add date
        yPosition += 10;
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, margin, yPosition);
        yPosition += 20;
        
        // Add report content
        doc.setFontSize(11);
        doc.setFont(undefined, 'normal');
        const splitText = doc.splitTextToSize(report, maxWidth);
        doc.text(splitText, margin, yPosition);
        
        // Save the PDF
        const fileName = `chest-xray-report-${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(fileName);
        toast.success('PDF downloaded successfully!');
      } catch (err) {
        console.error('Error generating PDF:', err);
        toast.error('Failed to generate PDF');
      }
    }
  };

  if (!image && !report) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className={`rounded-2xl p-8 backdrop-blur-sm border transition-all duration-300 ${
          darkMode
            ? 'bg-gray-800/50 border-gray-700'
            : 'bg-white/70 border-gray-200'
        }`}
      >
        <div className="text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className={`mx-auto w-20 h-20 rounded-full flex items-center justify-center mb-6 ${
              darkMode ? 'bg-gray-700' : 'bg-gray-100'
            }`}
          >
            <DocumentTextIcon className={`h-10 w-10 ${
              darkMode ? 'text-gray-400' : 'text-gray-400'
            }`} />
          </motion.div>
          <h3 className={`text-xl font-semibold mb-2 ${
            darkMode ? 'text-gray-300' : 'text-gray-600'
          }`}>
            No Report Generated
          </h3>
          <p className={`text-sm ${
            darkMode ? 'text-gray-500' : 'text-gray-500'
          }`}>
            Upload an X-ray image to generate a medical report
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="space-y-6"
    >
      {/* Image Display */}
      {image && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className={`rounded-2xl overflow-hidden backdrop-blur-sm border transition-all duration-300 ${
            darkMode
              ? 'bg-gray-800/50 border-gray-700'
              : 'bg-white/70 border-gray-200'
          }`}
        >
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className={`text-lg font-semibold flex items-center space-x-2 ${
                darkMode ? 'text-white' : 'text-gray-900'
              }`}>
                <EyeIcon className="h-5 w-5" />
                <span>X-ray Image</span>
              </h3>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsImageExpanded(true)}
                className={`p-2 rounded-lg transition-colors ${
                  darkMode
                    ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                }`}
              >
                <MagnifyingGlassIcon className="h-4 w-4" />
              </motion.button>
            </div>
            <div className="relative group">
              <img
                src={image}
                alt="Chest X-ray"
                className="w-full h-64 object-cover rounded-xl cursor-pointer transition-transform duration-300 group-hover:scale-105"
                onClick={() => setIsImageExpanded(true)}
              />
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 transition-all duration-300 rounded-xl" />
            </div>
          </div>
        </motion.div>
      )}

      {/* Patient Information */}
      {patientInfo && (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className={`rounded-2xl p-6 backdrop-blur-sm border transition-all duration-300 ${
            darkMode
              ? 'bg-gray-800/50 border-gray-700'
              : 'bg-white/70 border-gray-200'
          }`}
        >
          <h3 className={`text-lg font-semibold mb-4 flex items-center space-x-2 ${
            darkMode ? 'text-white' : 'text-gray-900'
          }`}>
            <UserIcon className="h-5 w-5" />
            <span>Patient Information</span>
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className={`p-3 rounded-lg ${
              darkMode ? 'bg-gray-700/50' : 'bg-gray-50'
            }`}>
              <p className={`text-xs font-medium mb-1 ${
                darkMode ? 'text-gray-400' : 'text-gray-500'
              }`}>
                Age
              </p>
              <p className={`text-sm font-semibold ${
                darkMode ? 'text-white' : 'text-gray-900'
              }`}>
                {patientInfo.age} years
              </p>
            </div>
            <div className={`p-3 rounded-lg ${
              darkMode ? 'bg-gray-700/50' : 'bg-gray-50'
            }`}>
              <p className={`text-xs font-medium mb-1 ${
                darkMode ? 'text-gray-400' : 'text-gray-500'
              }`}>
                Gender
              </p>
              <p className={`text-sm font-semibold ${
                darkMode ? 'text-white' : 'text-gray-900'
              }`}>
                {patientInfo.gender}
              </p>
            </div>
            <div className={`p-3 rounded-lg ${
              darkMode ? 'bg-gray-700/50' : 'bg-gray-50'
            }`}>
              <p className={`text-xs font-medium mb-1 ${
                darkMode ? 'text-gray-400' : 'text-gray-500'
              }`}>
                View
              </p>
              <p className={`text-sm font-semibold ${
                darkMode ? 'text-white' : 'text-gray-900'
              }`}>
                {patientInfo.view}
              </p>
            </div>
            <div className={`p-3 rounded-lg ${
              darkMode ? 'bg-gray-700/50' : 'bg-gray-50'
            }`}>
              <p className={`text-xs font-medium mb-1 ${
                darkMode ? 'text-gray-400' : 'text-gray-500'
              }`}>
                Ethnicity
              </p>
              <p className={`text-sm font-semibold ${
                darkMode ? 'text-white' : 'text-gray-900'
              }`}>
                {patientInfo.ethnicity}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Medical Report */}
      {report && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className={`rounded-2xl p-6 backdrop-blur-sm border transition-all duration-300 ${
            darkMode
              ? 'bg-gray-800/50 border-gray-700'
              : 'bg-white/70 border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className={`text-lg font-semibold flex items-center space-x-2 ${
              darkMode ? 'text-white' : 'text-gray-900'
            }`}>
              <DocumentTextIcon className="h-5 w-5" />
              <span>Medical Report</span>
            </h3>
            <div className="flex items-center space-x-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={downloadPDF}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  darkMode
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                }`}
                title="Download PDF"
              >
                <ArrowDownTrayIcon className="h-4 w-4" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={copyToClipboard}
                className={`p-2 rounded-lg transition-all duration-300 ${
                  copiedReport
                    ? 'bg-green-500 text-white'
                    : darkMode
                    ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                }`}
                title="Copy to clipboard"
              >
                <ClipboardDocumentIcon className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
          <div className={`p-4 rounded-xl border-l-4 border-medical-500 ${
            darkMode ? 'bg-gray-700/30' : 'bg-medical-50'
          }`}>
            <p className={`text-sm leading-relaxed ${
              darkMode ? 'text-gray-300' : 'text-gray-700'
            }`}>
              {report}
            </p>
          </div>
          <div className="mt-4 flex items-center space-x-2 text-xs text-gray-500">
            <CalendarIcon className="h-4 w-4" />
            <span>Generated on {new Date().toLocaleDateString()}</span>
          </div>
        </motion.div>
      )}

      {/* Image Modal */}
      <AnimatePresence>
        {isImageExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-75"
            onClick={() => setIsImageExpanded(false)}
          >
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
              className="max-w-4xl max-h-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={image}
                alt="Expanded X-ray"
                className="w-full h-full object-contain rounded-lg"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ReportDisplay;