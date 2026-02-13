import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ui/ThemeToggle';
import api from '../utils/api';
import { signUpWithEmail as supaSignUp, getSessionUser } from '../utils/supabaseAuth';

const Signup = () => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    // First name validation
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    } else if (formData.firstName.length < 2 || formData.firstName.length > 50) {
      newErrors.firstName = 'First name must be 2-50 characters';
    } else if (!/^[a-zA-Z\s]+$/.test(formData.firstName)) {
      newErrors.firstName = 'First name can only contain letters and spaces';
    }

    // Last name validation
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    } else if (formData.lastName.length < 2 || formData.lastName.length > 50) {
      newErrors.lastName = 'Last name must be 2-50 characters';
    } else if (!/^[a-zA-Z\s]+$/.test(formData.lastName)) {
      newErrors.lastName = 'Last name can only contain letters and spaces';
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Password must contain uppercase, lowercase, and number';
    }

    // Confirm password validation
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Terms agreement
    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = 'You must agree to the terms and conditions';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await api.signup(
        formData.firstName,
        formData.lastName,
        formData.email,
        formData.password
      );

      if (response.success) {
        // Store user data in localStorage
        localStorage.setItem('user', JSON.stringify(response.data.user));
        
        // Send welcome email to new user
        try {
          await api.sendNewUserEmail(formData.email);
        } catch (emailError) {
          console.log('Welcome email failed to send:', emailError);
          // Don't block signup if email fails
        }
        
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
        setErrors({ submit: response.message || 'Signup failed' });
      }
    } catch (error) {
      setErrors({ submit: 'Network error. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSupabaseSignup = async () => {
    setIsLoading(true);
    try {
      const result = await supaSignUp(formData.email, formData.password, {
        firstName: formData.firstName,
        lastName: formData.lastName,
      });
      
      console.log('Supabase signup result:', result);
      
      if (result.user) {
        const normalized = {
          _id: result.user.id,
          email: result.user.email,
          firstName: result.user.user_metadata?.firstName || '',
          lastName: result.user.user_metadata?.lastName || '',
          provider: 'supabase'
        };
        localStorage.setItem('user', JSON.stringify(normalized));
        
        // Check if email confirmation is required
        if (result.user.email_confirmed_at) {
          navigate('/dashboard/assistant');
        } else {
          // Email confirmation required
          navigate('/activate_account');
        }
      } else {
        // No user returned, might need email confirmation
        navigate('/activate_account');
      }
    } catch (err) {
      console.error('Supabase signup error:', err);
      setErrors({ submit: err.message || 'Supabase signup error' });
    } finally {
      setIsLoading(false);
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

      {/* Signup Form */}
      <div className="flex items-center justify-center px-4 sm:px-6 py-8" style={{minHeight: 'calc(100vh - 80px)'}}>
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 
              className="text-3xl font-bold mb-2"
              style={{
                color: isDark ? '#ffffff' : '#111827'
              }}
            >
              Join Emmaus
            </h1>
            <p 
              className="text-lg"
              style={{
                color: isDark ? '#d1d5db' : '#6b7280'
              }}
            >
              Create your account to get started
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label 
                    htmlFor="firstName" 
                    className="block text-sm font-medium mb-2"
                    style={{
                      color: isDark ? '#d1d5db' : '#374151'
                    }}
                  >
                    First name
                  </label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-base backdrop-blur-sm ${
                      errors.firstName ? 'border-red-500' : ''
                    }`}
                    style={{
                      backgroundColor: isDark ? 'rgba(17, 24, 39, 0.6)' : 'rgba(255, 255, 255, 0.6)',
                      borderColor: errors.firstName ? '#ef4444' : (isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(209, 213, 219, 0.3)'),
                      color: isDark ? '#ffffff' : '#111827',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)'
                    }}
                    placeholder="First name"
                  />
                  {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>}
                </div>
                <div>
                  <label 
                    htmlFor="lastName" 
                    className="block text-sm font-medium mb-2"
                    style={{
                      color: isDark ? '#d1d5db' : '#374151'
                    }}
                  >
                    Last name
                  </label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-base backdrop-blur-sm ${
                      errors.lastName ? 'border-red-500' : ''
                    }`}
                    style={{
                      backgroundColor: isDark ? 'rgba(17, 24, 39, 0.6)' : 'rgba(255, 255, 255, 0.6)',
                      borderColor: errors.lastName ? '#ef4444' : (isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(209, 213, 219, 0.3)'),
                      color: isDark ? '#ffffff' : '#111827',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)'
                    }}
                    placeholder="Last name"
                  />
                  {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>}
                </div>
              </div>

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
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-base backdrop-blur-sm ${
                    errors.email ? 'border-red-500' : ''
                  }`}
                  style={{
                    backgroundColor: isDark ? 'rgba(17, 24, 39, 0.6)' : 'rgba(255, 255, 255, 0.6)',
                    borderColor: errors.email ? '#ef4444' : (isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(209, 213, 219, 0.3)'),
                    color: isDark ? '#ffffff' : '#111827',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                  placeholder="Enter your email"
                />
                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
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
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-base backdrop-blur-sm ${
                    errors.password ? 'border-red-500' : ''
                  }`}
                  style={{
                    backgroundColor: isDark ? 'rgba(17, 24, 39, 0.6)' : 'rgba(255, 255, 255, 0.6)',
                    borderColor: errors.password ? '#ef4444' : (isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(209, 213, 219, 0.3)'),
                    color: isDark ? '#ffffff' : '#111827',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                  placeholder="Create a password"
                />
                {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
              </div>

              <div>
                <label 
                  htmlFor="confirmPassword" 
                  className="block text-sm font-medium mb-2"
                  style={{
                    color: isDark ? '#d1d5db' : '#374151'
                  }}
                >
                  Confirm password
                </label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors text-base backdrop-blur-sm ${
                    errors.confirmPassword ? 'border-red-500' : ''
                  }`}
                  style={{
                    backgroundColor: isDark ? 'rgba(17, 24, 39, 0.6)' : 'rgba(255, 255, 255, 0.6)',
                    borderColor: errors.confirmPassword ? '#ef4444' : (isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(209, 213, 219, 0.3)'),
                    color: isDark ? '#ffffff' : '#111827',
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                  placeholder="Confirm your password"
                />
                {errors.confirmPassword && <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>}
              </div>

              <div className="flex items-start">
                <input
                  type="checkbox"
                  id="agreeToTerms"
                  name="agreeToTerms"
                  checked={formData.agreeToTerms}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
                  style={{
                    borderColor: isDark ? '#374151' : '#d1d5db'
                  }}
                />
                <label 
                  htmlFor="agreeToTerms" 
                  className="ml-2 text-sm"
                  style={{
                    color: isDark ? '#d1d5db' : '#6b7280'
                  }}
                >
                  I agree to the{' '}
                  <a 
                    href="/terms" 
                    className="font-medium transition-colors hover:opacity-70"
                    style={{
                      color: isDark ? '#60a5fa' : '#3b82f6'
                    }}
                  >
                    Terms of Service
                  </a>
                  {' '}and{' '}
                  <a 
                    href="/privacy" 
                    className="font-medium transition-colors hover:opacity-70"
                    style={{
                      color: isDark ? '#60a5fa' : '#3b82f6'
                    }}
                  >
                    Privacy Policy
                  </a>
                </label>
              </div>
              {errors.agreeToTerms && <p className="text-red-500 text-sm mt-1">{errors.agreeToTerms}</p>}

              {errors.submit && (
                <div 
                  className="p-3 rounded-lg text-sm"
                  style={{
                    backgroundColor: isDark ? '#7f1d1d' : '#fef2f2',
                    color: isDark ? '#fca5a5' : '#dc2626'
                  }}
                >
                  {errors.submit}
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
                {isLoading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p 
                className="text-sm"
                style={{
                  color: isDark ? '#d1d5db' : '#6b7280'
                }}
              >
                Already have an account?{' '}
                <Link 
                  to="/login" 
                  className="font-medium transition-colors hover:opacity-70"
                  style={{
                    color: isDark ? '#60a5fa' : '#3b82f6'
                  }}
                >
                  Sign in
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
                onClick={handleSupabaseSignup}
                disabled={isLoading}
                className="w-full py-3 rounded-lg transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: isDark ?  '#0ea5e9':'#0284c7',
                  color: '#ffffff',
                  border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(17, 24, 39, 0.2)'}`
                }}
              >
                {isLoading ? 'Creating...' : 'Sign up with Supabase'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
