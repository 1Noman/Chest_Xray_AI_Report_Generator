import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChatBubbleLeftRightIcon,
  PaperAirplaneIcon,
  UserIcon,
  CpuChipIcon,
  XMarkIcon,
  InformationCircleIcon,
  HeartIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import axios from 'axios';

const FloatingChatbot = ({ darkMode, chatHistory, setChatHistory }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [localChatHistory, setLocalChatHistory] = useState([
    {
      type: 'bot',
      content: 'Hello! I\'m your medical assistant. I can help you with:\n\n• Information about chest X-ray analysis\n• General medical questions\n• How to use this system\n• Medical terminology explanations\n\nHow can I assist you today?',
      timestamp: new Date()
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [localChatHistory]);

  // Generate session ID on component mount
  useEffect(() => {
    if (!sessionId) {
      setSessionId(Date.now().toString());
    }
  }, []);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSendMessage = async () => {
    if (!message.trim() || isLoading) return;
    
    const userMessage = message.trim();
    setMessage('');
    setIsLoading(true);
    
    // Add user message
    const newUserMessage = { type: 'user', content: userMessage, timestamp: new Date() };
    setLocalChatHistory(prev => [...prev, newUserMessage]);

    try {
      // Send to general chat endpoint
      const response = await axios.post('/api/general-chat', {
        message: userMessage,
        sessionId: sessionId
      });

      if (response.data && response.data.success) {
        const result = response.data;
        if (result && result.success) {
          const botMessage = {
            type: 'bot',
            content: result.response,
            timestamp: new Date(),
          };
          setLocalChatHistory(prev => [...prev, botMessage]);
          
          // Update global chat history
          if (setChatHistory) {
            setChatHistory(prev => [...prev, {
              message: userMessage,
              response: result.response,
              timestamp: result.timestamp
            }]);
          }
        } else {
          throw new Error('Invalid response format');
        }
      } else {
        throw new Error('Failed to get response');
      }
    } catch (error) {
      console.error('Error in chat:', error);
      // Provide helpful fallback responses
      let fallbackResponse = '';
      const lowerMessage = userMessage.toLowerCase();
      
      if (lowerMessage.includes('system') || lowerMessage.includes('how') || lowerMessage.includes('use')) {
        fallbackResponse = 'This is a Chest X-ray Analysis System powered by AI. To use it:\n\n1. Upload a chest X-ray image\n2. Wait for the AI to generate a medical report\n3. Ask questions about the report using the chat feature\n\nThe system uses advanced machine learning models to analyze medical images and provide detailed reports.';
      } else if (lowerMessage.includes('medical') || lowerMessage.includes('health') || lowerMessage.includes('chest')) {
        fallbackResponse = 'I can help with general medical information about chest X-rays:\n\n• Chest X-rays help detect lung conditions\n• Common findings include pneumonia, fractures, or fluid\n• Always consult a qualified physician for medical advice\n• This AI system assists but doesn\'t replace professional diagnosis\n\nWhat specific medical topic would you like to know about?';
      } else if (lowerMessage.includes('report') || lowerMessage.includes('analysis')) {
        fallbackResponse = 'To get a medical report:\n\n1. Click "Choose File" or drag & drop an X-ray image\n2. The AI will analyze the image automatically\n3. A detailed report will be generated\n4. You can then ask specific questions about the findings\n\nThe analysis includes findings, impressions, and recommendations.';
      } else {
        fallbackResponse = 'I\'m here to help with medical questions and system information. You can ask me about:\n\n• How to use this X-ray analysis system\n• General medical information\n• Chest X-ray terminology\n• System features and capabilities\n\nWhat would you like to know?';
      }
      
      const errorMessage = {
        type: 'bot',
        content: fallbackResponse,
        timestamp: new Date(),
      };
      setLocalChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickQuestions = [
    "How does this system work?",
    "What can chest X-rays detect?",
    "How accurate is the AI analysis?",
    "What should I do with the report?"
  ];

  const handleQuickQuestion = (question) => {
    setMessage(question);
    setTimeout(() => handleSendMessage(), 100);
  };

  return (
    <>
      {/* Floating Chat Button */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 z-50 w-16 h-16 rounded-full shadow-lg transition-all duration-300 ${
          darkMode
            ? 'bg-medical-600 hover:bg-medical-700 text-white'
            : 'bg-medical-500 hover:bg-medical-600 text-white'
        }`}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <XMarkIcon className="h-8 w-8 mx-auto" />
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChatBubbleLeftRightIcon className="h-8 w-8 mx-auto" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.8 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className={`fixed bottom-24 right-6 z-40 w-96 h-96 rounded-2xl shadow-2xl border ${
              darkMode
                ? 'bg-gray-800 border-gray-700'
                : 'bg-white border-gray-200'
            }`}
          >
            {/* Header */}
            <div className={`p-4 border-b rounded-t-2xl ${
              darkMode
                ? 'bg-gray-900 border-gray-700'
                : 'bg-medical-50 border-gray-200'
            }`}>
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-full ${
                  darkMode ? 'bg-medical-600' : 'bg-medical-500'
                }`}>
                  <HeartIcon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className={`font-semibold ${
                    darkMode ? 'text-white' : 'text-gray-900'
                  }`}>
                    Medical Assistant
                  </h3>
                  <p className={`text-sm ${
                    darkMode ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Ask me anything about medical analysis
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 h-64">
              <div className="space-y-4">
                {localChatHistory.map((msg, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`flex items-start space-x-2 max-w-xs ${
                      msg.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                    }`}>
                      <div className={`p-2 rounded-full ${
                        msg.type === 'user'
                          ? darkMode ? 'bg-blue-600' : 'bg-blue-500'
                          : darkMode ? 'bg-medical-600' : 'bg-medical-500'
                      }`}>
                        {msg.type === 'user' ? (
                          <UserIcon className="h-4 w-4 text-white" />
                        ) : (
                          <CpuChipIcon className="h-4 w-4 text-white" />
                        )}
                      </div>
                      <div className={`px-3 py-2 rounded-2xl ${
                        msg.type === 'user'
                          ? darkMode
                            ? 'bg-blue-600 text-white'
                            : 'bg-blue-500 text-white'
                          : darkMode
                            ? 'bg-gray-700 text-gray-100'
                            : 'bg-gray-100 text-gray-900'
                      }`}>
                        <p className="text-sm whitespace-pre-line">{msg.content}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {/* Loading indicator */}
                {isLoading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex justify-start"
                  >
                    <div className="flex items-center space-x-2">
                      <div className={`p-2 rounded-full ${
                        darkMode ? 'bg-medical-600' : 'bg-medical-500'
                      }`}>
                        <CpuChipIcon className="h-4 w-4 text-white" />
                      </div>
                      <div className={`px-3 py-2 rounded-2xl ${
                        darkMode ? 'bg-gray-700' : 'bg-gray-100'
                      }`}>
                        <div className="flex space-x-1">
                          {[0, 1, 2].map((i) => (
                            <motion.div
                              key={i}
                              animate={{ y: [0, -5, 0] }}
                              transition={{
                                duration: 0.6,
                                repeat: Infinity,
                                delay: i * 0.1,
                              }}
                              className={`w-2 h-2 rounded-full ${
                                darkMode ? 'bg-gray-400' : 'bg-gray-500'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
                
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Quick Questions */}
            {localChatHistory.length === 1 && (
              <div className={`px-4 py-2 border-t ${
                darkMode ? 'border-gray-700' : 'border-gray-200'
              }`}>
                <p className={`text-xs mb-2 ${
                  darkMode ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Quick questions:
                </p>
                <div className="flex flex-wrap gap-1">
                  {quickQuestions.map((question, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickQuestion(question)}
                      className={`text-xs px-2 py-1 rounded-full transition-colors ${
                        darkMode
                          ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                      }`}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Area */}
            <div className={`p-4 border-t rounded-b-2xl ${
              darkMode ? 'border-gray-700' : 'border-gray-200'
            }`}>
              <div className="flex space-x-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask about medical analysis..."
                  className={`flex-1 px-3 py-2 rounded-xl border text-sm transition-all duration-200 focus:ring-2 focus:ring-medical-500 focus:border-transparent ${
                    darkMode
                      ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500'
                  }`}
                  disabled={isLoading}
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSendMessage}
                  disabled={!message.trim() || isLoading}
                  className={`px-3 py-2 rounded-xl transition-all duration-200 ${
                    !message.trim() || isLoading
                      ? darkMode
                        ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : 'bg-medical-500 hover:bg-medical-600 text-white'
                  }`}
                >
                  <PaperAirplaneIcon className="h-4 w-4" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingChatbot;