import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { CheckCircleIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const VerifyEmail = () => {
  const [verificationStatus, setVerificationStatus] = useState('verifying'); // 'verifying', 'success', 'error'
  const [errorMessage, setErrorMessage] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        // Get token and userId from URL query parameters
        const queryParams = new URLSearchParams(location.search);
        const token = queryParams.get('token');
        const userId = queryParams.get('userId');

        if (!token || !userId) {
          setVerificationStatus('error');
          setErrorMessage('Invalid verification link. Missing token or user ID.');
          return;
        }

        // Call the verification endpoint
        const response = await axios.get(`http://localhost:5007/api/auth/verify-email?token=${token}&userId=${userId}`);
        
        setVerificationStatus('success');
        toast.success('Email verified successfully!');
      } catch (error) {
        setVerificationStatus('error');
        setErrorMessage(error.response?.data?.error || 'Verification failed. Please try again.');
        toast.error(error.response?.data?.error || 'Verification failed');
      }
    };

    verifyEmail();
  }, [location.search]);

  const handleRedirect = () => {
    navigate('/login');
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4"
    >
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">Email Verification</h2>
          
          {verificationStatus === 'verifying' && (
            <div className="mt-8 flex flex-col items-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              <p className="mt-4 text-lg text-gray-600">Verifying your email...</p>
            </div>
          )}

          {verificationStatus === 'success' && (
            <div className="mt-8 flex flex-col items-center">
              <CheckCircleIcon className="h-16 w-16 text-green-500" />
              <p className="mt-4 text-lg text-gray-600">Your email has been verified successfully!</p>
              <button
                onClick={handleRedirect}
                className="mt-6 w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Proceed to Login
              </button>
            </div>
          )}

          {verificationStatus === 'error' && (
            <div className="mt-8 flex flex-col items-center">
              <ExclamationCircleIcon className="h-16 w-16 text-red-500" />
              <p className="mt-4 text-lg text-gray-600">Verification failed</p>
              <p className="mt-2 text-sm text-red-500">{errorMessage}</p>
              <button
                onClick={handleRedirect}
                className="mt-6 w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Return to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default VerifyEmail;