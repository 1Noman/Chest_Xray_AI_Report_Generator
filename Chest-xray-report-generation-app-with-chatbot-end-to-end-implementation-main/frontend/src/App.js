import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthPage from './pages/AuthPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import VerifyEmail from './components/VerifyEmail';
import RoleSelectionPage from './pages/RoleSelectionPage';
import PatientDashboardPage from './pages/PatientDashboardPage';
import TechnicianDashboardPage from './pages/TechnicianDashboardPage';
import DoctorDashboardPage from './pages/DoctorDashboardPage';
import './App.css';

// Protected Route Component
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-medical-500"></div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  return children;
}

// Main App Content Component
function AppContent() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-medical-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      
      {/* Protected Routes */}
      <Route path="/role-selection" element={
        <ProtectedRoute>
          <RoleSelectionPage />
        </ProtectedRoute>
      } />
      
      <Route path="/dashboard/patient" element={
        <ProtectedRoute>
          <PatientDashboardPage />
        </ProtectedRoute>
      } />
      
      <Route path="/dashboard/medical_technician" element={
        <ProtectedRoute>
          <TechnicianDashboardPage />
        </ProtectedRoute>
      } />
      
      <Route path="/dashboard/doctor" element={
        <ProtectedRoute>
          <DoctorDashboardPage />
        </ProtectedRoute>
      } />
      
      {/* Legacy dashboard route - redirects to role selection */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Navigate to="/role-selection" replace />
        </ProtectedRoute>
      } />
      
      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/auth" replace />} />
      <Route path="*" element={<Navigate to="/auth" replace />} />
    </Routes>
  );
}

// Legacy function removed - functionality moved to individual dashboard pages

// Main App Component with AuthProvider and Router
function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;