import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import LandingPage from './components/LandingPage';
import Login from './components/Login';
import Signup from './components/Signup';
import Dashboard from './components/Dashboard';
import Logout from './components/Logout';
import ActivateAccount from './components/ActivateAccount';
import ChangePassword from './components/ChangePassword';
import ForgotPassword from './components/ForgotPassword';
import PasswordChange from './components/PasswordChange';
import DashboardGuard from './components/DashboardGuard';
import PDFViewer from './components/PDFViewer';
import FounderStory from './components/FounderStory';
import SupabaseTest from './components/SupabaseTest';
import TestSignup from './components/TestSignup';

function App() {
  return (
    <ThemeProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/logout" element={<Logout />} />
            <Route path="/activate_account" element={<ActivateAccount />} />
            <Route path="/change-password" element={<ChangePassword />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/change_password/:randomString" element={<PasswordChange />} />
            <Route path="/founder-story" element={<FounderStory />} />
            <Route path="/test-supabase" element={<SupabaseTest />} />
            <Route path="/test-auth" element={<TestSignup />} />
            <Route path="/dashboard/*" element={
              <DashboardGuard>
                <Dashboard />
              </DashboardGuard>
            } />
            <Route path="/pdf-viewer" element={<PDFViewer />} />
          </Routes>
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
