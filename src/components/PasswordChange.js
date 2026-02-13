import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../utils/api';

const PasswordChange = () => {
  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSuccess, setIsSuccess] = useState(false);
  const { randomString } = useParams();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear errors when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.newPassword.trim()) {
      newErrors.newPassword = 'New password is required';
    } else if (formData.newPassword.length < 6) {
      newErrors.newPassword = 'New password must be at least 6 characters';
    } else {
      // Check password requirements
      const hasUpperCase = /[A-Z]/.test(formData.newPassword);
      const hasLowerCase = /[a-z]/.test(formData.newPassword);
      const hasNumbers = /\d/.test(formData.newPassword);
      
      if (!hasUpperCase || !hasLowerCase || !hasNumbers) {
        newErrors.newPassword = 'Password must contain uppercase, lowercase, and number';
      }
    }

    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const response = await api.changePasswordWithToken(formData.newPassword, randomString);
      
      if (response.success) {
        setIsSuccess(true);
        
        // Redirect to dashboard after 3 seconds
        setTimeout(() => {
          navigate('/dashboard');
        }, 3000);
      } else {
        setErrors({ submit: response.message || 'Failed to change password. Please try again.' });
      }
      
    } catch (error) {
      setErrors({ submit: 'Network error. Please check your connection and try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4 sm:px-6">
        <div className="w-full max-w-sm sm:max-w-md text-center">
          <div className="space-y-6 sm:space-y-8">
            {/* Success Animation */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto bg-green-500 rounded-full flex items-center justify-center animate-scale-in">
              <svg className="w-10 h-10 sm:w-12 sm:h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            
            <div className="space-y-3 sm:space-y-4">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 animate-fade-in-up">
                Password Changed! ✅
              </h1>
              
              <p className="text-base sm:text-lg text-gray-600 animate-fade-in-up" style={{animationDelay: '0.1s'}}>
                Your password has been successfully updated
              </p>
              
              <p className="text-sm sm:text-base text-gray-500 animate-fade-in-up" style={{animationDelay: '0.2s'}}>
                Redirecting you to dashboard...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4">
        <div className="text-center">
          <div className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
            Emmaus AI
          </div>
        </div>
      </div>

      {/* Password Change Form */}
      <div className="flex items-center justify-center px-4 sm:px-6 py-8 sm:py-0" style={{minHeight: 'calc(100vh - 120px)'}}>
        <div className="w-full max-w-sm sm:max-w-md">
          <div className="text-center mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Change Your Password</h1>
            <p className="text-sm sm:text-base text-gray-600">Enter your new secure password</p>
            <p className="text-xs text-gray-500 mt-2">Password must contain uppercase, lowercase, and number</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            <div>
              <input
                type="password"
                id="newPassword"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                className={`w-full px-4 py-2.5 sm:py-3 border rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm sm:text-base ${
                  errors.newPassword ? 'border-red-300 focus:border-red-500' : 'border-gray-300'
                }`}
                placeholder="New password"
                disabled={isLoading}
              />
              {errors.newPassword && (
                <p className="text-red-500 text-xs mt-1 ml-4">{errors.newPassword}</p>
              )}
            </div>

            <div>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={`w-full px-4 py-2.5 sm:py-3 border rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm sm:text-base ${
                  errors.confirmPassword ? 'border-red-300 focus:border-red-500' : 'border-gray-300'
                }`}
                placeholder="Confirm new password"
                disabled={isLoading}
              />
              {errors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1 ml-4">{errors.confirmPassword}</p>
              )}
            </div>

            {errors.submit && (
              <div className="text-red-500 text-xs sm:text-sm text-center bg-red-50 py-2 px-4 rounded-full">
                {errors.submit}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 sm:py-3 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <svg className="w-4 h-4 animate-spin mr-2" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Changing Password...
                </>
              ) : (
                'Change Password'
              )}
            </button>
          </form>

          <div className="mt-6 sm:mt-8 text-center">
            <p className="text-xs sm:text-sm text-gray-600">
              Remember your password?{' '}
              <Link to="/login" className="text-gray-900 font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Custom animations */}
      <style jsx>{`
        @keyframes scale-in {
          0% {
            opacity: 0;
            transform: scale(0.5);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        @keyframes fade-in-up {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-scale-in {
          animation: scale-in 0.5s ease-out;
        }
        
        .animate-fade-in-up {
          animation: fade-in-up 0.6s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
};

export default PasswordChange;
