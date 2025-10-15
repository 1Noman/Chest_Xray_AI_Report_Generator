import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  UserIcon,
  BeakerIcon,
  UserGroupIcon,
  ArrowRightIcon,
  SunIcon,
  MoonIcon,
  HeartIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

const RoleSelectionPage = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Load dark mode preference from localStorage
  useEffect(() => {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    setDarkMode(savedDarkMode);
    if (savedDarkMode) {
      document.documentElement.classList.add('dark');
    }
  }, []);

  // Redirect to auth if not authenticated
  useEffect(() => {
    if (!user) {
      navigate('/auth');
    }
  }, [user, navigate]);

  // Toggle dark mode
  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem('darkMode', newDarkMode.toString());
    if (newDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const allRoles = [
    {
      id: 'patient',
      title: 'Patient Portal',
      description: 'Access your medical reports, view X-ray analysis, and chat with AI assistant',
      icon: UserIcon,
      color: 'from-blue-500 to-blue-600',
      features: ['View Medical Reports', 'AI Chat Assistant', 'Payment Management', 'Report History']
    },
    {
      id: 'medical_technician',
      title: 'Medical Technician',
      description: 'Upload X-ray images for AI analysis and manage patient imaging data',
      icon: BeakerIcon,
      color: 'from-green-500 to-green-600',
      features: ['Upload X-ray Images', 'Patient Management', 'Analysis Reports', 'Quality Control']
    },
    {
      id: 'doctor',
      title: 'Doctor Dashboard',
      description: 'Review patient reports, analyze AI findings, and manage medical cases',
      icon: UserGroupIcon,
      color: 'from-purple-500 to-purple-600',
      features: ['Patient Reports', 'AI Analysis Review', 'Medical Insights', 'Case Management']
    }
  ];

  // Filter roles to only show the user's role
  const roles = user ? allRoles.filter(role => role.id === user.role) : allRoles;

  const handleRoleSelect = (roleId) => {
    setSelectedRole(roleId);
    // Navigate to the appropriate dashboard based on role
    setTimeout(() => {
      navigate(`/dashboard/${roleId}`);
    }, 500);
  };

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  if (!user) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      darkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100'
    }`}>
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className={`backdrop-blur-md border-b transition-all duration-300 ${
          darkMode
            ? 'bg-gray-900/80 border-gray-700'
            : 'bg-white/80 border-gray-200'
        }`}
      >
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Logo and Title */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="flex items-center space-x-3"
            >
              <div className="relative">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 bg-gradient-to-r from-medical-500 to-primary-600 rounded-full opacity-20"
                />
                <HeartIcon className="h-10 w-10 text-medical-500 relative z-10" />
              </div>
              <div>
                <h1 className={`text-2xl font-bold ${
                  darkMode ? 'text-white' : 'text-gray-900'
                }`}>
                  MedAI
                  <span className="bg-gradient-to-r from-medical-500 to-primary-600 bg-clip-text text-transparent">
                    Vision
                  </span>
                </h1>
                <p className={`text-sm ${
                  darkMode ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  Advanced Medical Imaging Analysis
                </p>
              </div>
            </motion.div>

            {/* User Info and Controls */}
            <div className="flex items-center space-x-4">
              <div className={`text-sm ${
                darkMode ? 'text-gray-300' : 'text-gray-600'
              }`}>
                Welcome, {user.first_name || user.email}
              </div>
              
              {/* Dark Mode Toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleDarkMode}
                className={`p-2 rounded-lg transition-colors ${
                  darkMode
                    ? 'bg-gray-800 text-yellow-400 hover:bg-gray-700'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {darkMode ? (
                  <SunIcon className="h-5 w-5" />
                ) : (
                  <MoonIcon className="h-5 w-5" />
                )}
              </motion.button>

              {/* Logout Button */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleLogout}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  darkMode
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-red-500 text-white hover:bg-red-600'
                }`}
              >
                Logout
              </motion.button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className={`text-4xl font-bold mb-4 ${
            darkMode ? 'text-white' : 'text-gray-900'
          }`}>
            Access Your Dashboard
          </h2>
          <p className={`text-lg ${
            darkMode ? 'text-gray-400' : 'text-gray-600'
          }`}>
            Welcome! Click below to access your {user?.role?.replace('_', ' ')} dashboard
          </p>
        </motion.div>

        {/* Role Cards */}
        <div className="flex justify-center max-w-6xl mx-auto">
          {roles.map((role, index) => {
            const Icon = role.icon;
            const isSelected = selectedRole === role.id;
            
            return (
              <motion.div
                key={role.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                whileHover={{ scale: 1.02, y: -5 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleRoleSelect(role.id)}
                className={`relative cursor-pointer rounded-2xl p-8 transition-all duration-300 ${
                  darkMode ? 'bg-gray-800' : 'bg-white'
                } shadow-xl hover:shadow-2xl ${
                  isSelected ? 'ring-4 ring-medical-500' : ''
                }`}
              >
                {/* Background Gradient */}
                <div className={`absolute inset-0 bg-gradient-to-br ${role.color} opacity-5 rounded-2xl`} />
                
                {/* Icon */}
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br ${role.color} mb-6`}>
                  <Icon className="h-8 w-8 text-white" />
                </div>

                {/* Content */}
                <h3 className={`text-2xl font-bold mb-3 ${
                  darkMode ? 'text-white' : 'text-gray-900'
                }`}>
                  {role.title}
                </h3>
                
                <p className={`text-sm mb-6 ${
                  darkMode ? 'text-gray-400' : 'text-gray-600'
                }`}>
                  {role.description}
                </p>

                {/* Features */}
                <ul className="space-y-2 mb-6">
                  {role.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className={`text-sm flex items-center ${
                      darkMode ? 'text-gray-300' : 'text-gray-700'
                    }`}>
                      <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${role.color} mr-3`} />
                      {feature}
                    </li>
                  ))}
                </ul>

                {/* Action Button */}
                <motion.div
                  whileHover={{ x: 5 }}
                  className={`flex items-center justify-center space-x-2 py-3 px-6 rounded-lg bg-gradient-to-r ${role.color} text-white font-medium`}
                >
                  <span>Access Dashboard</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </motion.div>

                {/* Loading Overlay */}
                {isSelected && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute inset-0 bg-black bg-opacity-20 rounded-2xl flex items-center justify-center"
                  >
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default RoleSelectionPage;