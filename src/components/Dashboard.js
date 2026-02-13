import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ui/ThemeToggle';
import Chat from './dashboard/Chat';
import Assistant from './dashboard/Assistant';
import Education from './dashboard/Education';
import SavedPrograms from './dashboard/SavedPrograms';
import ProgramDetails from './dashboard/ProgramDetails';
import Career from './dashboard/Career';
import SavedJobs from './dashboard/SavedJobs';
import JobDetails from './dashboard/JobDetails';
import Applications from './dashboard/Applications';
import Documents from './dashboard/Documents';
import Profile from './dashboard/Profile';
import MyGoal from './dashboard/MyGoal';
import Settings from './dashboard/Settings';

const Dashboard = () => {
  const { isDark } = useTheme();
  const [isLoading, setIsLoading] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showText, setShowText] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const spinIntervalRef = useRef(null);

  // Check if user is logged in
  useEffect(() => {
    const user = localStorage.getItem('user');
    if (!user) {
      navigate('/login');
      return;
    }
    
    // Parse user data to ensure it's valid
    try {
      const userData = JSON.parse(user);
      if (!userData._id) {
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }
      setIsLoading(false);
    } catch (error) {
      localStorage.removeItem('user');
      navigate('/login');
    }
  }, [navigate]);

  // Default redirect to chat
  useEffect(() => {
    if (location.pathname === '/dashboard') {
      navigate('/dashboard/chat');
    }
  }, [location.pathname, navigate]);

  // Disable body scrolling completely
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    document.body.style.height = '100vh';
    document.body.style.maxHeight = '100vh';
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.height = '100vh';
    document.documentElement.style.maxHeight = '100vh';
    
    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.height = 'unset';
      document.body.style.maxHeight = 'unset';
      document.documentElement.style.overflow = 'unset';
      document.documentElement.style.height = 'unset';
      document.documentElement.style.maxHeight = 'unset';
    };
  }, []);

  // AI Icon spinning animation
  useEffect(() => {
    const startSpinning = () => {
      setIsSpinning(true);
      setTimeout(() => {
        setIsSpinning(false);
        // Schedule next spin in 10-20 seconds
        const nextDelay = Math.floor(Math.random() * 11000) + 10000; // 10-20 seconds
        spinIntervalRef.current = setTimeout(startSpinning, nextDelay);
      }, 2000); // Spin for 2 seconds
    };

    // Start the first spin after 5 seconds
    const initialDelay = setTimeout(startSpinning, 5000);

    return () => {
      clearTimeout(initialDelay);
      if (spinIntervalRef.current) {
        clearTimeout(spinIntervalRef.current);
      }
    };
  }, []);


  const navItems = [
    { 
      name: 'Chat', 
      path: '/dashboard/chat', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      )
    },
    { 
      name: 'Education', 
      path: '/dashboard/education/1', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
        </svg>
      )
    },
    { 
      name: 'Career', 
      path: '/dashboard/career/1', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      )
    },
    { 
      name: 'Applications', 
      path: '/dashboard/applications', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      )
    },
    { 
      name: 'My Goal', 
      path: '/dashboard/mygoal', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
        </svg>
      )
    },
    { 
      name: 'Documents', 
      path: '/dashboard/documents', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      )
    },
    { 
      name: 'Profile', 
      path: '/dashboard/profile', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      )
    }
  ];

  const handleLogout = () => {
    navigate('/logout');
  };

  const toggleSidebar = () => {
    if (isSidebarCollapsed) {
      // Opening sidebar - hide text first, then show after animation
      setShowText(false);
      setIsSidebarCollapsed(false);
      setTimeout(() => {
        setShowText(true);
      }, 300); // Wait for animation to complete
    } else {
      // Closing sidebar - hide text immediately
      setShowText(false);
      setIsSidebarCollapsed(true);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-gray-300 border-t-gray-900 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`h-screen flex overflow-hidden transition-colors duration-300 ${
      isDark ? 'bg-gray-900' : 'bg-white'
    }`} style={{ height: '100vh', maxHeight: '100vh' }}>
      {/* Left Navigation */}
      <div className={`${isSidebarCollapsed ? 'w-16' : 'w-64'} flex flex-col relative transition-all duration-300 ease-in-out ${
        isDark ? 'bg-gray-800 border-r border-gray-700' : 'bg-white border-r border-gray-200'
      }`} style={{ height: '100vh', maxHeight: '100vh' }}>
        {/* Logo and Toggle Button */}
        <div className="p-4">
          <div className="flex items-center justify-between">
            <div 
              className={`flex items-center ${isSidebarCollapsed ? 'cursor-pointer hover:bg-gray-50 rounded-lg p-2 -m-2 transition-colors duration-200' : ''}`}
              onClick={isSidebarCollapsed ? toggleSidebar : undefined}
            >
              <svg width="30" height="20" viewBox="0 0 15 10" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-3">
                <rect x="11" width="4" height="4" rx="2" fill="#5C16FF"/>
                <path d="M6 0C8.20914 0 10 1.79086 10 4V10H6V0Z" fill="black"/>
                <path d="M4 4.00355C1.79086 4.00159 0.00158764 2.20914 0.0035461 1.66893e-06L6.00354 0.00532082C8.21268 0.00727927 10.002 1.79973 10 4.00887L4 4.00355Z" fill="black"/>
              </svg>
              <div className={`transition-all duration-300 ease-in-out overflow-hidden ${!isSidebarCollapsed && showText ? 'opacity-100 max-w-full' : 'opacity-0 max-w-0'}`}>
                <h1 className={`font-bold text-2xl whitespace-nowrap ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                 AI Project
                </h1>
              </div>
            </div>
            {!isSidebarCollapsed && (
              <div className="flex items-center space-x-2">
                <ThemeToggle className="scale-75" />
                <button
                  onClick={toggleSidebar}
                  className={`p-1 rounded-full transition-colors duration-200 ${
                    isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                  }`}
                >
                  <svg className={`w-4 h-4 ${
                    isDark ? 'text-gray-300' : 'text-gray-600'
                  }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 py-4 space-y-2">
          {navItems.map((item, index) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex items-center ${isSidebarCollapsed ? 'justify-center pl-2 pr-2' : 'pl-4 pr-3'} py-2 text-left transition-all duration-300 rounded-full mx-2 w-full ${
                location.pathname === item.path 
                  ? (isDark ? 'bg-gray-700 shadow-sm border border-gray-600' : 'bg-gradient-primary/20 shadow-sm border border-primary-blue/20')
                  : (isDark ? 'hover:bg-gray-700 hover:border hover:border-gray-600' : 'hover:bg-gradient-primary/10 hover:border hover:border-primary-blue/10')
              }`}
              title={isSidebarCollapsed ? item.name : ''}
            >
              <span className={`${isSidebarCollapsed ? 'mr-0' : 'mr-3'} ${
                isSidebarCollapsed 
                  ? (isDark ? 'text-blue-400' : 'text-primary-blue')
                  : (isDark ? 'text-gray-300' : 'text-gray-600')
              }`}>
                {isSidebarCollapsed ? (
                  <div className="scale-110">
                    {item.icon}
                  </div>
                ) : (
                  item.icon
                )}
              </span>
              {!isSidebarCollapsed && (
                <span className={`font-medium ${
                  isDark ? 'text-gray-200' : 'text-gray-700'
                }`}>{item.name}</span>
              )}
            </button>
          ))}
        </nav>

      </div>

      {/* Main Content */}
      <div className={`flex-1 flex flex-col relative transition-colors duration-300 ${
        isDark ? 'bg-gray-900' : 'bg-white'
      }`}>
        {/* Page Content - Full Height */}
        <div className="flex-1 overflow-hidden">
        <Routes>
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/education/:page" element={<Education />} />
          <Route path="/education" element={<Education />} />
          <Route path="/education/saved" element={<SavedPrograms />} />
          <Route path="/education/program/:programId" element={<ProgramDetails />} />
          <Route path="/career/:page" element={<Career />} />
          <Route path="/career" element={<Career />} />
          <Route path="/career/saved" element={<SavedJobs />} />
          <Route path="/career/job/:jobId" element={<JobDetails />} />
          <Route path="/applications" element={<Applications />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/mygoal" element={<MyGoal />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
        </div>

        {/* Overlay Buttons - Top Right */}
        <div className="absolute top-4 right-4 flex items-center space-x-3 z-50">
          <button 
            onClick={() => navigate('/dashboard/assistant')}
            className="flex items-center justify-center w-8 h-8 hover:opacity-80 transition-all duration-300 rounded-full shadow-lg"
            style={{
              background: 'linear-gradient(135deg, #91D9F9 0%, #E6C9F1 100%)'
            }}
          >
            <svg className={`w-6 h-6 transition-transform duration-200 ${isSpinning ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" style={{ animationDuration: isSpinning ? '0.5s' : 'inherit' }}>
              <defs>
                <linearGradient id="aiGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#91D9F9" />
                  <stop offset="100%" stopColor="#E6C9F1" />
                </linearGradient>
              </defs>
              <path fillRule="evenodd" clipRule="evenodd" d="M12 3.25C12.4142 3.25 12.75 3.58579 12.75 4V6.4C12.75 6.81421 12.4142 7.15 12 7.15C11.5858 7.15 11.25 6.81421 11.25 6.4V4C11.25 3.58579 11.5858 3.25 12 3.25ZM3.25 12C3.25 11.5858 3.58579 11.25 4 11.25H6.4C6.81421 11.25 7.15 11.5858 7.15 12C7.15 12.4142 6.81421 12.75 6.4 12.75H4C3.58579 12.75 3.25 12.4142 3.25 12ZM16.85 12C16.85 11.5858 17.1858 11.25 17.6 11.25H20C20.4142 11.25 20.75 11.5858 20.75 12C20.75 12.4142 20.4142 12.75 20 12.75H17.6C17.1858 12.75 16.85 12.4142 16.85 12ZM12 16.85C12.4142 16.85 12.75 17.1858 12.75 17.6V20C12.75 20.4142 12.4142 20.75 12 20.75C11.5858 20.75 11.25 20.4142 11.25 20V17.6C11.25 17.1858 11.5858 16.85 12 16.85Z" fill="url(#aiGradient)" stroke="url(#aiGradient)" strokeWidth="0.5"></path>
              <g opacity="0.8">
                <path d="M18.187 5.81244C18.4799 6.10534 18.4799 6.58021 18.187 6.8731L16.49 8.57016C16.1971 8.86305 15.7222 8.86305 15.4293 8.57016C15.1364 8.27727 15.1364 7.80239 15.4293 7.5095L17.1264 5.81244C17.4193 5.51955 17.8941 5.51955 18.187 5.81244Z" fill="url(#aiGradient)" stroke="url(#aiGradient)" strokeWidth="0.3"></path>
                <path d="M5.81244 5.81262C6.10534 5.51973 6.58021 5.51973 6.8731 5.81262L8.57016 7.50968C8.86305 7.80257 8.86305 8.27744 8.57016 8.57034C8.27727 8.86323 7.80239 8.86323 7.5095 8.57034L5.81244 6.87328C5.51955 6.58039 5.51955 6.10551 5.81244 5.81262Z" fill="url(#aiGradient)" stroke="url(#aiGradient)" strokeWidth="0.3"></path>
                <path d="M8.57037 15.4291C8.86327 15.722 8.86327 16.1969 8.57037 16.4898L6.87332 18.1868C6.58042 18.4797 6.10555 18.4797 5.81266 18.1868C5.51976 17.8939 5.51976 17.419 5.81266 17.1262L7.50971 15.4291C7.80261 15.1362 8.27748 15.1362 8.57037 15.4291Z" fill="url(#aiGradient)" stroke="url(#aiGradient)" strokeWidth="0.3"></path>
                <path d="M15.4291 15.4293C15.722 15.1364 16.1969 15.1364 16.4898 15.4293L18.1868 17.1263C18.4797 17.4192 18.4797 17.8941 18.1868 18.187C17.8939 18.4799 17.419 18.4799 17.1262 18.187L15.4291 16.4899C15.1362 16.197 15.1362 15.7222 15.4291 15.4293Z" fill="url(#aiGradient)" stroke="url(#aiGradient)" strokeWidth="0.3"></path>
              </g>
            </svg>
          </button>

          <button 
            onClick={() => navigate('/dashboard/settings')}
            className="flex items-center justify-center w-8 h-8 hover:opacity-80 transition-all duration-300 rounded-full shadow-lg"
            style={{
              backgroundColor: '#E6C9F1'
            }}
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>

          <button 
            onClick={handleLogout}
            className="flex items-center justify-center w-8 h-8 bg-red-600 hover:bg-red-700 transition-all duration-300 rounded-full"
          >
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
