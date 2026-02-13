import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const Waitlist = () => {
  const [userName, setUserName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Get user name from localStorage or API
    const user = localStorage.getItem('user');
    if (user) {
      const userData = JSON.parse(user);
      setUserName(userData.firstName);
    }
    
    // Simulate loading for 3 seconds
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 sm:px-6">
      <div className="w-full max-w-sm sm:max-w-md text-center">
        {isLoading ? (
          <div className="space-y-6 sm:space-y-8">
            {/* Clean Loading Animation */}
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 mx-auto">
              {/* Main spinner ring */}
              <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-transparent border-t-gray-900 rounded-full animate-spin"></div>
              
              {/* Inner pulsing circle */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-gray-900 rounded-full animate-pulse"></div>
            </div>
            
            {/* Clean loading text */}
            <div className="space-y-4">
              <div className="text-sm sm:text-base text-gray-600 animate-pulse">
                Setting up your account...
              </div>
              
              {/* Simple progress bar */}
              <div className="w-48 mx-auto bg-gray-200 rounded-full h-1">
                <div className="bg-gray-900 h-1 rounded-full animate-progress"></div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-8">
            {/* Clean Success Animation */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto bg-gray-900 rounded-full flex items-center justify-center animate-scale-in">
              <svg className="w-10 h-10 sm:w-12 sm:h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            
            <div className="space-y-3 sm:space-y-4">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 animate-fade-in-up">
                {userName ? `Hi ${userName}! 👋` : 'Welcome! 👋'}
              </h1>
              
              <p className="text-base sm:text-lg text-gray-600 animate-fade-in-up" style={{animationDelay: '0.1s'}}>
                Thanks for being part of the waitlist for Emmaus AI
              </p>
              
              <p className="text-sm sm:text-base text-gray-500 animate-fade-in-up" style={{animationDelay: '0.2s'}}>
                We are working on getting our first product ready :)
              </p>
              
              <p className="text-xs sm:text-sm text-gray-400 animate-fade-in-up" style={{animationDelay: '0.3s'}}>
                You will get notified once launched
              </p>
            </div>
            
            <div className="space-y-3 sm:space-y-4 animate-fade-in-up" style={{animationDelay: '0.4s'}}>
              <Link 
                to="/" 
                className="inline-block px-4 sm:px-6 py-2.5 sm:py-3 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors text-sm sm:text-base"
              >
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Waitlist;

// Add custom animations
const styles = `
  @keyframes progress {
    0% { width: 0%; }
    100% { width: 100%; }
  }
  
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
  
  .animate-progress {
    animation: progress 3s ease-out;
  }
  
  .animate-scale-in {
    animation: scale-in 0.5s ease-out;
  }
  
  .animate-fade-in-up {
    animation: fade-in-up 0.6s ease-out forwards;
    opacity: 0;
  }
`;

// Inject styles
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.type = "text/css";
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);
}
