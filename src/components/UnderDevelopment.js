import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const UnderDevelopment = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to waitlist after a short delay
    const timer = setTimeout(() => {
      navigate('/waitlist');
    }, 2000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="h-screen bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        {/* Logo */}
        <h1 className="font-bold text-gray-900 text-4xl mb-8">Emmaus AI</h1>
        
        {/* Main Message */}
        <div className="bg-white rounded-2xl p-8 shadow-sm">
          <div className="mb-6">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Under Development</h2>
            <p className="text-gray-600 leading-relaxed">
              We're working hard to bring you an amazing experience. 
              Emmaus AI will be launching soon!
            </p>
          </div>
          
          {/* Redirect Message */}
          <div className="pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-500 mb-4">
              Redirecting you to join our waitlist...
            </p>
            <div className="w-8 h-8 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin mx-auto"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnderDevelopment;
