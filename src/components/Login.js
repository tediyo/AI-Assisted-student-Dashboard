import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ui/ThemeToggle';
import api from '../utils/api';
import { signInWithEmail as supaSignIn, getSessionUser, resendSignupConfirmation } from '../utils/supabaseAuth';

const Login = () => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [supabaseError, setSupabaseError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    
    // Clear error when user starts typing
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.password) {
      setErrors({ submit: 'Please fill in all fields' });
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.login(formData.email, formData.password);

      if (response.success) {
        // Store user data and token in localStorage
        const userData = {
          ...response.data.user,
          token: response.data.token
        };
        localStorage.setItem('user', JSON.stringify(userData));
        
        // Check activation status
        try {
          const activationResponse = await api.checkActivation(response.data.user._id);
          
          if (activationResponse.accountActivated) {
            // User is activated, go to assistant
            navigate('/dashboard/assistant');
          } else {
            // User not activated, go to activation page
            navigate('/activate_account');
          }
        } catch (activationError) {
          // If activation check fails, default to activation page
          navigate('/activate_account');
        }
      } else {
        setErrors({ submit: response.message || 'Login failed' });
      }
    } catch (error) {
      setErrors({ submit: 'Network error. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSupabaseSignIn = async () => {
    setIsLoading(true);
    try {
      const data = await supaSignIn(formData.email, formData.password);
      const user = await getSessionUser();
      if (user) {
        // Normalize to existing localStorage shape used by the app
        const normalized = {
          _id: user.id,
          email: user.email,
          firstName: user.user_metadata?.firstName || user.user_metadata?.first_name || '',
          lastName: user.user_metadata?.lastName || user.user_metadata?.last_name || '',
          provider: 'supabase',
          token: data.session?.access_token || ''
        };
        localStorage.setItem('user', JSON.stringify(normalized));
        navigate('/dashboard/assistant');
      } else {
        setErrors({ submit: 'Login failed. Please check your credentials.' });
      }
    } catch (err) {
      console.error('Supabase login error:', err);
      const msg = err?.message || 'Login failed. Please try again.';
      setErrors({ submit: msg });
      setSupabaseError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendSignupConfirmation(formData.email);
      setErrors({ submit: 'Verification email sent. Check your inbox.' });
    } catch (e) {
      setErrors({ submit: e.message || 'Failed to resend email.' });
    }
  };

  return (
    <div 
      className="min-h-screen transition-colors duration-300"
      style={{
        backgroundColor: isDark ? '#111827' : '#ffffff'
      }}
    >
      {/* Navigation */}
      <nav className="px-4 sm:px-6 py-4 flex items-center justify-between">
        <Link 
          to="/" 
          className="inline-flex items-center text-sm font-medium transition-colors hover:opacity-70"
          style={{
            color: isDark ? '#d1d5db' : '#6b7280'
          }}
        >
          <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </Link>
        <ThemeToggle className="scale-75" />
      </nav>

      {/* Login Form */}
      <div className="flex items-center justify-center px-4 sm:px-6 py-8" style={{minHeight: 'calc(100vh - 80px)'}}>
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 
              className="text-3xl font-bold mb-2"
              style={{
                color: isDark ? '#ffffff' : '#111827'
              }}
            >
              Welcome back
            </h1>
            <p 
              className="text-lg"
              style={{
                color: isDark ? '#d1d5db' : '#6b7280'
              }}
            >
              Sign in to your Emmaus account
            </p>
          </div>

          <div 
            className="p-8 rounded-2xl border backdrop-blur-sm"
            style={{
              backgroundColor: isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(255, 255, 255, 0.6)',
              borderColor: isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(229, 231, 235, 0.3)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)'
            }}
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label 
                  htmlFor="email" 
                  className="block text-sm font-medium mb-2"
                  style={{
                    color: isDark ? '#d1d5db' : '#374151'
                  }}
                >
                  Email address
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-base backdrop-blur-sm"
                  style={{
                    backgroundColor: isDark ? 'rgba(17, 24, 39, 0.6)' : 'rgba(255, 255, 255, 0.6)',
                    borderColor: isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(209, 213, 219, 0.3)',
                    color: isDark ? '#ffffff' : '#111827',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                  placeholder="Enter your email"
                />
              </div>

              <div>
                <label 
                  htmlFor="password" 
                  className="block text-sm font-medium mb-2"
                  style={{
                    color: isDark ? '#d1d5db' : '#374151'
                  }}
                >
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-base backdrop-blur-sm"
                  style={{
                    backgroundColor: isDark ? 'rgba(17, 24, 39, 0.6)' : 'rgba(255, 255, 255, 0.6)',
                    borderColor: isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(209, 213, 219, 0.3)',
                    color: isDark ? '#ffffff' : '#111827',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                  placeholder="Enter your password"
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    style={{
                      borderColor: isDark ? '#374151' : '#d1d5db'
                    }}
                  />
                  <span 
                    className="ml-2 text-sm"
                    style={{
                      color: isDark ? '#d1d5db' : '#6b7280'
                    }}
                  >
                    Remember me
                  </span>
                </label>
                <Link 
                  to="/forgot-password" 
                  className="text-sm font-medium transition-colors hover:opacity-70"
                  style={{
                    color: isDark ? '#60a5fa' : '#3b82f6'
                  }}
                >
                  Forgot password?
                </Link>
              </div>

              {errors.submit && (
                <div 
                  className="p-3 rounded-lg text-sm"
                  style={{
                    backgroundColor: isDark ? '#7f1d1d' : '#fef2f2',
                    color: isDark ? '#fca5a5' : '#dc2626'
                  }}
                >
                  {errors.submit}
                  {supabaseError && supabaseError.toLowerCase().includes('not confirmed') && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        className="underline text-blue-600"
                      >
                        Resend verification email
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 text-white rounded-lg transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed backdrop-blur-sm"
                style={{
                  backgroundColor: isDark ?  'rgba(17, 24, 39, 0.9)':'rgba(255, 255, 255, 0.9)',
                  color: isDark ? '#111827' : '#ffffff',
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(17, 24, 39, 0.2)'}`
                }}
              >
                {isLoading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p 
                className="text-sm"
                style={{
                  color: isDark ? '#d1d5db' : '#6b7280'
                }}
              >
                Don't have an account?{' '}
                <Link 
                  to="/signup" 
                  className="font-medium transition-colors hover:opacity-70"
                  style={{
                    color: isDark ? '#60a5fa' : '#3b82f6'
                  }}
                >
                  Sign up
                </Link>
              </p>
            </div>

            <div className="mt-4">
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t" style={{ borderColor: isDark ? '#374151' : '#e5e7eb' }}></div>
                </div>
                <div className="relative flex justify-center">
                  <span className="px-2 text-sm" style={{ color: isDark ? '#9ca3af' : '#6b7280' }}>or</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSupabaseSignIn}
                disabled={isLoading}
                className="w-full py-3 rounded-lg transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: isDark ?  '#0ea5e9':'#0284c7',
                  color: '#ffffff',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(17, 24, 39, 0.2)'}`
                }}
              >
                {isLoading ? 'Connecting...' : 'Sign in with Supabase'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
