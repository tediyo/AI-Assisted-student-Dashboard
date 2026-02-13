import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut as supaSignOut } from '../utils/supabaseAuth';

const Logout = () => {
  const navigate = useNavigate();
  const [showTick, setShowTick] = useState(false);

  useEffect(() => {
    // Show tick after 2 seconds
    const tickTimer = setTimeout(() => {
      setShowTick(true);
    }, 2000);

    // Clear localStorage, sign out of Supabase, and redirect after 3 seconds
    const redirectTimer = setTimeout(async () => {
      try { await supaSignOut(); } catch (e) {}
      localStorage.removeItem('user');
      navigate('/login');
    }, 3000);

    return () => {
      clearTimeout(tickTimer);
      clearTimeout(redirectTimer);
    };
  }, [navigate]);

  return (
    <div className="h-screen flex items-center justify-center bg-white">
      <div className="text-center">
        {/* Logout Animation Circle */}
        <div className="relative w-24 h-24 mx-auto mb-8">
          {/* Outer spinning circle */}
          <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
          
          {/* Inner spinning circle */}
          <div className="absolute inset-2 border-4 border-gray-300 rounded-full animate-spin"></div>
          
          {/* Success circle with tick */}
          {showTick && (
            <div className="absolute inset-0 bg-green-400 rounded-full flex items-center justify-center animate-pulse">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
          )}
        </div>
        
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-gray-900">
            {showTick ? 'Logged out successfully!' : 'Logging out...'}
          </h2>
          <p className="text-gray-600">
            {showTick ? 'Redirecting to login...' : 'Please wait'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Logout;
