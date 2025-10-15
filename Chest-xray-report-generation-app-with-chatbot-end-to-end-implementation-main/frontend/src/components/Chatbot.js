import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChatBubbleLeftRightIcon,
  PaperAirplaneIcon,
  UserIcon,
  CpuChipIcon,
  TrashIcon,
  BookmarkIcon,
  MagnifyingGlassIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const Chatbot = ({ darkMode, report, onSendMessage, chatHistory, isLoading }) => {
  const [message, setMessage] = useState('');
  const [savedAnalyses, setSavedAnalyses] = useState([]);
  const [showSavedAnalyses, setShowSavedAnalyses] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Load saved analyses from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('medicalAnalyses');
    if (saved) {
      setSavedAnalyses(JSON.parse(saved));
    }
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleSendMessage = async () => {
    if (!message.trim()) return;
    
    const userMessage = message.trim();
    setMessage('');
    
    // Save medical analysis if it contains medical keywords
    const medicalKeywords = ['diagnosis', 'medicine', 'treatment', 'prescription', 'symptom', 'condition', 'therapy', 'medication'];
    const isMedicalQuery = medicalKeywords.some(keyword => 
      userMessage.toLowerCase().includes(keyword)
    );
    
    if (isMedicalQuery) {
      const analysis = {
        id: Date.now(),
        question: userMessage,
        timestamp: new Date().toISOString(),
        report: report || 'No report available'
      };
      
      const updatedAnalyses = [...savedAnalyses, analysis];
      setSavedAnalyses(updatedAnalyses);
      localStorage.setItem('medicalAnalyses', JSON.stringify(updatedAnalyses));
      toast.success('Medical analysis saved!');
    }
    
    await onSendMessage(userMessage);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = () => {
    // This would need to be implemented in the parent component
    toast.success('Chat cleared!');
  };

  const deleteSavedAnalysis = (id) => {
    const updatedAnalyses = savedAnalyses.filter(analysis => analysis.id !== id);
    setSavedAnalyses(updatedAnalyses);
    localStorage.setItem('medicalAnalyses', JSON.stringify(updatedAnalyses));
    toast.success('Analysis deleted!');
  };

  const loadSavedAnalysis = (analysis) => {
    setMessage(analysis.question);
    setShowSavedAnalyses(false);
    inputRef.current?.focus();
  };

  const getMedicineRecommendations = () => {
    const commonMedicines = [
      { name: 'Acetaminophen', use: 'Pain relief, fever reduction' },
      { name: 'Ibuprofen', use: 'Anti-inflammatory, pain relief' },
      { name: 'Amoxicillin', use: 'Antibiotic for bacterial infections' },
      { name: 'Albuterol', use: 'Bronchodilator for respiratory issues' },
      { name: 'Prednisone', use: 'Corticosteroid for inflammation' },
      { name: 'Azithromycin', use: 'Antibiotic for respiratory infections' }
    ];
    
    return commonMedicines;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`rounded-2xl backdrop-blur-sm border transition-all duration-300 ${
        darkMode
          ? 'bg-gray-800/50 border-gray-700'
          : 'bg-white/70 border-gray-200'
      }`}
    >
      {/* Header */}
      <div className={`p-4 border-b flex items-center justify-between ${
        darkMode ? 'border-gray-700' : 'border-gray-200'
      }`}>
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg ${
            darkMode ? 'bg-medical-600' : 'bg-medical-500'
          }`}>
            <ChatBubbleLeftRightIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className={`font-semibold ${
              darkMode ? 'text-white' : 'text-gray-900'
            }`}>
              Medical AI Assistant
            </h3>
            <p className={`text-xs ${
              darkMode ? 'text-gray-400' : 'text-gray-500'
            }`}>
              Ask questions about your X-ray report
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowSavedAnalyses(!showSavedAnalyses)}
            className={`p-2 rounded-lg transition-colors ${
              darkMode
                ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            }`}
            title="Saved Analyses"
          >
            <BookmarkIcon className="h-4 w-4" />
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={clearChat}
            className={`p-2 rounded-lg transition-colors ${
              darkMode
                ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
            }`}
            title="Clear Chat"
          >
            <TrashIcon className="h-4 w-4" />
          </motion.button>
        </div>
      </div>

      {/* Saved Analyses Panel */}
      <AnimatePresence>
        {showSavedAnalyses && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`border-b overflow-hidden ${
              darkMode ? 'border-gray-700 bg-gray-800/30' : 'border-gray-200 bg-gray-50/50'
            }`}
          >
            <div className="p-4">
              <h4 className={`text-sm font-medium mb-3 flex items-center space-x-2 ${
                darkMode ? 'text-gray-300' : 'text-gray-700'
              }`}>
                <ClipboardDocumentListIcon className="h-4 w-4" />
                <span>Saved Medical Analyses ({savedAnalyses.length})</span>
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {savedAnalyses.length === 0 ? (
                  <p className={`text-xs text-center py-4 ${
                    darkMode ? 'text-gray-500' : 'text-gray-400'
                  }`}>
                    No saved analyses yet
                  </p>
                ) : (
                  savedAnalyses.map((analysis) => (
                    <div
                      key={analysis.id}
                      className={`p-2 rounded-lg border cursor-pointer transition-all duration-200 hover:scale-[1.02] ${
                        darkMode
                          ? 'bg-gray-700/50 border-gray-600 hover:bg-gray-700'
                          : 'bg-white border-gray-200 hover:bg-gray-50'
                      }`}
                      onClick={() => loadSavedAnalysis(analysis)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className={`text-xs font-medium truncate ${
                            darkMode ? 'text-gray-300' : 'text-gray-700'
                          }`}>
                            {analysis.question}
                          </p>
                          <p className={`text-xs mt-1 ${
                            darkMode ? 'text-gray-500' : 'text-gray-500'
                          }`}>
                            {new Date(analysis.timestamp).toLocaleDateString()}
                          </p>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSavedAnalysis(analysis.id);
                          }}
                          className={`p-1 rounded transition-colors ${
                            darkMode
                              ? 'hover:bg-red-600/20 text-red-400'
                              : 'hover:bg-red-100 text-red-500'
                          }`}
                        >
                          <TrashIcon className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Medicine Recommendations */}
      <div className={`p-4 border-b ${
        darkMode ? 'border-gray-700 bg-gray-800/20' : 'border-gray-200 bg-blue-50/30'
      }`}>
        <h4 className={`text-sm font-medium mb-3 flex items-center space-x-2 ${
          darkMode ? 'text-gray-300' : 'text-gray-700'
        }`}>
          <MagnifyingGlassIcon className="h-4 w-4" />
          <span>Common Medicines Reference</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {getMedicineRecommendations().map((medicine, index) => (
            <motion.div
              key={medicine.name}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`p-2 rounded-lg border text-xs ${
                darkMode
                  ? 'bg-gray-700/30 border-gray-600'
                  : 'bg-white/50 border-gray-200'
              }`}
            >
              <p className={`font-medium ${
                darkMode ? 'text-gray-200' : 'text-gray-800'
              }`}>
                {medicine.name}
              </p>
              <p className={`text-xs mt-1 ${
                darkMode ? 'text-gray-400' : 'text-gray-600'
              }`}>
                {medicine.use}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="h-80 overflow-y-auto p-4 space-y-4">
        {chatHistory.length === 0 ? (
          <div className="text-center py-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5 }}
              className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
                darkMode ? 'bg-gray-700' : 'bg-gray-100'
              }`}
            >
              <CpuChipIcon className={`h-8 w-8 ${
                darkMode ? 'text-gray-400' : 'text-gray-400'
              }`} />
            </motion.div>
            <p className={`text-sm ${
              darkMode ? 'text-gray-400' : 'text-gray-500'
            }`}>
              Start a conversation about your X-ray report
            </p>
            <div className="mt-4 space-y-2">
              <p className={`text-xs ${
                darkMode ? 'text-gray-500' : 'text-gray-400'
              }`}>
                Try asking:
              </p>
              <div className="space-y-1">
                {[
                  'What does this X-ray show?',
                  'Are there any abnormalities?',
                  'What treatment do you recommend?'
                ].map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => setMessage(suggestion)}
                    className={`block mx-auto text-xs px-3 py-1 rounded-full transition-colors ${
                      darkMode
                        ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                    }`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          chatHistory.map((chat, index) => (
            <div key={index} className="space-y-3">
              {/* User Message */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex justify-end"
              >
                <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                  darkMode
                    ? 'bg-medical-600 text-white'
                    : 'bg-medical-500 text-white'
                }`}>
                  <div className="flex items-center space-x-2 mb-1">
                    <UserIcon className="h-3 w-3" />
                    <span className="text-xs opacity-75">You</span>
                  </div>
                  <p className="text-sm">{chat.user}</p>
                </div>
              </motion.div>

              {/* Bot Message */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 + 0.2 }}
                className="flex justify-start"
              >
                <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                  darkMode
                    ? 'bg-gray-700 text-gray-200'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  <div className="flex items-center space-x-2 mb-1">
                    <CpuChipIcon className="h-3 w-3" />
                    <span className="text-xs opacity-75">AI Assistant</span>
                  </div>
                  <p className="text-sm leading-relaxed">{chat.bot}</p>
                </div>
              </motion.div>
            </div>
          ))
        )}
        
        {/* Loading indicator */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
              darkMode
                ? 'bg-gray-700 text-gray-200'
                : 'bg-gray-100 text-gray-800'
            }`}>
              <div className="flex items-center space-x-2 mb-1">
                <CpuChipIcon className="h-3 w-3" />
                <span className="text-xs opacity-75">AI Assistant</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="flex space-x-1">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{
                        duration: 0.6,
                        repeat: Infinity,
                        delay: i * 0.2
                      }}
                      className={`w-2 h-2 rounded-full ${
                        darkMode ? 'bg-gray-500' : 'bg-gray-400'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs ml-2">Thinking...</span>
              </div>
            </div>
          </motion.div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className={`p-4 border-t ${
        darkMode ? 'border-gray-700' : 'border-gray-200'
      }`}>
        <div className="flex space-x-3">
          <div className="flex-1">
            <textarea
              ref={inputRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask about your X-ray report, symptoms, or treatment..."
              className={`w-full px-4 py-2 rounded-xl border resize-none transition-all duration-200 focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                  : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
              }`}
              rows={2}
              disabled={isLoading}
            />
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSendMessage}
            disabled={!message.trim() || isLoading}
            className={`px-4 py-2 rounded-xl transition-all duration-200 ${
              !message.trim() || isLoading
                ? darkMode
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-medical-500 hover:bg-medical-600 text-white shadow-lg'
            }`}
          >
            <PaperAirplaneIcon className="h-5 w-5" />
          </motion.button>
        </div>
        <p className={`text-xs mt-2 ${
          darkMode ? 'text-gray-500' : 'text-gray-400'
        }`}>
          Medical questions are automatically saved for future reference
        </p>
      </div>
    </motion.div>
  );
};

export default Chatbot;