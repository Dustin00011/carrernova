import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import LandingPage from './pages/LandingPage';
import TopNavBar from './components/TopNavBar';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import StudentDashboard from './pages/StudentDashboard';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import JobListing from './pages/JobListing';
import JobDetails from './pages/JobDetails';
import ApplicationTracker from './pages/ApplicationTracker';
import ProfilePage from './pages/ProfilePage';
import RecruiterDashboard from './pages/RecruiterDashboard';
import AdminPanel from './pages/AdminPanel';
import ErrorBoundary from './components/ErrorBoundary';

import Sidebar from './components/Sidebar';

function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, userRole, loading } = useAuth();

  if (loading) return <div>Loading...</div>;
  if (!currentUser) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(userRole)) return <Navigate to="/" replace />;
  
  return children;
}

// Layout Wrappers
const PublicLayout = ({ children }) => (
  <div className="flex flex-col min-h-screen w-full">
    <TopNavBar />
    <div className="flex-1 flex flex-col w-full">
      {children}
    </div>
  </div>
);

const DashboardLayout = ({ children }) => (
  <div className="flex flex-col md:flex-row min-h-screen w-full">
    <Sidebar />
    <div className="flex-1 flex flex-col w-full h-screen overflow-y-auto bg-background">
      <div className="md:hidden">
        {/* On mobile, we still want the TopNavBar for the notification bell, 
            but the sidebar handles the bottom nav. */}
        <TopNavBar />
      </div>
      <div className="flex-1 p-xs md:p-0">
        {children}
      </div>
    </div>
  </div>
);

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes (TopNavBar) */}
      <Route path="/" element={<PublicLayout><LandingPage /></PublicLayout>} />
      <Route path="/login" element={<PublicLayout><LoginPage /></PublicLayout>} />
      <Route path="/signup" element={<PublicLayout><SignupPage /></PublicLayout>} />
      <Route path="/jobs" element={
        <ProtectedRoute allowedRoles={['student', 'recruiter', 'admin']}>
          <PublicLayout><JobListing /></PublicLayout>
        </ProtectedRoute>
      } />
      <Route path="/jobs/:id" element={
        <ProtectedRoute allowedRoles={['student', 'recruiter', 'admin']}>
          <PublicLayout><JobDetails /></PublicLayout>
        </ProtectedRoute>
      } />
      <Route path="/applications" element={
        <ProtectedRoute allowedRoles={['student']}>
          <PublicLayout><ApplicationTracker /></PublicLayout>
        </ProtectedRoute>
      } />

      {/* Dashboard Routes (Left Sidebar) */}
      <Route path="/dashboard/student" element={
        <ProtectedRoute allowedRoles={['student']}>
          <DashboardLayout><StudentDashboard /></DashboardLayout>
        </ProtectedRoute>
      } />
      <Route path="/resume" element={
        <ProtectedRoute allowedRoles={['student']}>
          <DashboardLayout><ResumeAnalyzer /></DashboardLayout>
        </ProtectedRoute>
      } />
      <Route path="/dashboard/recruiter" element={
        <ProtectedRoute allowedRoles={['recruiter']}>
          <DashboardLayout><RecruiterDashboard /></DashboardLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin" element={
        <ProtectedRoute>
          <DashboardLayout><AdminPanel /></DashboardLayout>
        </ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute>
          <DashboardLayout><ProfilePage /></DashboardLayout>
        </ProtectedRoute>
      } />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </BrowserRouter>
    </AuthProvider>
  );
}
