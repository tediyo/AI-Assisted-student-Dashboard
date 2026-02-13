import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import ThemeToggle from './ui/ThemeToggle';
import api from '../utils/api';

const LandingPage = () => {
  const { isDark } = useTheme();
  const [, setIsNavVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isScrolled, setIsScrolled] = useState(false);
  const [visibleCards, setVisibleCards] = useState(new Set([0, 1, 2, 3, 4]));
  
  // Email subscription state
  const [email, setEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState('idle'); // 'idle', 'success', 'error'
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setIsScrolled(currentScrollY > 50);
      // Always keep navbar visible - make it sticky
      setIsNavVisible(true);
      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  // Intersection Observer for animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = parseInt(entry.target.dataset.index);
            setVisibleCards(prev => new Set([...prev, index]));
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: '0px 0px -50px 0px'
      }
    );

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      const elements = document.querySelectorAll('[data-index]');
      elements.forEach(el => observer.observe(el));
    }, 100);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  const handleEmailSubscription = async (e) => {
    e.preventDefault();
    
    if (!email || !email.includes('@')) {
      setSubscriptionStatus('error');
      setErrorMessage('Please enter a valid email address');
      return;
    }

    setIsSubscribing(true);
    setSubscriptionStatus('idle');
    setErrorMessage('');

    try {
      const data = await api.sendNewSubscriberEmail(email);

      if (data.message && data.message.includes('successfully')) {
        setSubscriptionStatus('success');
        setEmail('');
        
        // Reset success state after 3 seconds
        setTimeout(() => {
          setSubscriptionStatus('idle');
        }, 3000);
      } else {
        setSubscriptionStatus('error');
        setErrorMessage(data.error || 'Failed to subscribe. Please try again.');
      }
    } catch (error) {
      setSubscriptionStatus('error');
      setErrorMessage('Network error. Please check your connection and try again.');
    } finally {
      setIsSubscribing(false);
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
      <nav 
        className={`fixed top-0 left-0 right-0 z-50 border-b transition-all duration-500 ease-out flex items-center justify-between px-6 sm:px-12 ${isScrolled ? 'py-3 shadow-xl' : 'py-4 shadow-none'}`}
        style={{
          backgroundColor: isDark 
            ? (isScrolled ? 'rgba(17, 24, 39, 0.7)' : 'rgba(17, 24, 39, 0.5)') 
            : (isScrolled ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.4)'),
          borderColor: isDark 
            ? (isScrolled ? 'rgba(55, 65, 81, 0.4)' : 'rgba(55, 65, 81, 0.2)') 
            : (isScrolled ? 'rgba(229, 231, 235, 0.5)' : 'rgba(229, 231, 235, 0.3)'),
          backdropFilter: isScrolled ? 'blur(24px)' : 'blur(16px)',
          WebkitBackdropFilter: isScrolled ? 'blur(24px)' : 'blur(16px)',
          transform: isScrolled ? 'translateY(-2px)' : 'translateY(0)',
          boxShadow: isScrolled 
            ? (isDark ? '0 8px 32px rgba(0, 0, 0, 0.2)' : '0 8px 32px rgba(0, 0, 0, 0.08)')
            : 'none'
        }}
      >
        {/* Logo */}
        <Link 
          to="/"
          className="text-2xl sm:text-3xl font-bold transition-all duration-500 ease-out hover:opacity-80 cursor-pointer"
          style={{
            color: isDark ? '#ffffff' : '#000000',
            transform: isScrolled ? 'scale(0.95)' : 'scale(1)',
            filter: isScrolled ? 'brightness(1.1)' : 'brightness(1)'
          }}
        >
          Emmaus
        </Link>
        
        {/* Middle Links - Hidden on mobile */}
        <div className="hidden md:flex space-x-8">
          <a 
            href="#features" 
            className="text-sm font-medium transition-colors hover:opacity-70"
            style={{
              color: isDark ? '#ffffff' : '#000000'
            }}
          >
            Features
          </a>
          <a 
            href="/founder-story" 
            className="text-sm font-medium transition-colors hover:opacity-70"
            style={{
              color: isDark ? '#ffffff' : '#000000'
            }}
          >
            Founder Story
          </a>
          <a 
            href="#about" 
            className="text-sm font-medium transition-colors hover:opacity-70"
            style={{
              color: isDark ? '#ffffff' : '#000000'
            }}
          >
            About
          </a>
        </div>
        
        {/* Right Buttons */}
        <div className="flex items-center space-x-4">
          <Link 
            to="/login" 
            className="text-sm font-medium transition-colors hover:opacity-70"
            style={{
              color: isDark ? '#ffffff' : '#000000'
            }}
          >
            Login
          </Link>
          <Link 
            to="/signup" 
            className={`px-6 py-2 rounded-lg transition-all duration-200 text-sm font-medium hover:opacity-90 backdrop-blur-sm ${isDark ? 'btn-light-bg' : 'btn-dark-bg'}`}
            style={{
              backgroundColor: isDark ?  'rgba(17, 24, 39, 0.9)':'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(17, 24, 39, 0.2)'}`
            }}
          >
            Get Started
          </Link>
          <ThemeToggle className="scale-75 sm:scale-90" />
        </div>
      </nav>

      {/* Hero Section */}
      <section 
        className="px-4 sm:px-6 h-screen flex flex-col justify-center text-center relative"
        style={{
          backgroundColor: isDark ? '#111827' : '#ffffff'
        }}
      >
        {/* Enhanced Background Gradient with Brand Colors */}
        <div 
          className="absolute inset-0"
          style={{
            background: isDark 
              ? 'linear-gradient(135deg, rgba(145, 217, 249, 0.12) 0%, rgba(230, 201, 241, 0.12) 50%, rgba(145, 217, 249, 0.12) 100%)'
              : 'linear-gradient(135deg, rgba(145, 217, 249, 0.08) 0%, rgba(230, 201, 241, 0.08) 50%, rgba(145, 217, 249, 0.08) 100%)'
          }}
        ></div>
        
        {/* Floating Glass Elements with Brand Colors */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div 
            className="absolute top-20 left-10 w-32 h-32 rounded-full opacity-15 animate-float-gentle"
            style={{
              background: 'linear-gradient(135deg, rgba(145, 217, 249, 0.2), rgba(230, 201, 241, 0.2))',
              filter: 'blur(40px)'
            }}
          ></div>
          <div 
            className="absolute top-40 right-20 w-24 h-24 rounded-full opacity-12 animate-float-gentle"
            style={{
              background: 'linear-gradient(135deg, rgba(230, 201, 241, 0.2), rgba(145, 217, 249, 0.2))',
              filter: 'blur(30px)',
              animationDelay: '2s'
            }}
          ></div>
          <div 
            className="absolute bottom-32 left-1/4 w-40 h-40 rounded-full opacity-10 animate-float-gentle"
            style={{
              background: 'linear-gradient(135deg, rgba(145, 217, 249, 0.2), rgba(230, 201, 241, 0.2))',
              filter: 'blur(50px)',
              animationDelay: '4s'
            }}
          ></div>
          <div 
            className="absolute top-1/2 right-1/3 w-28 h-28 rounded-full opacity-8 animate-float-gentle"
            style={{
              background: 'linear-gradient(135deg, rgba(230, 201, 241, 0.15), rgba(145, 217, 249, 0.15))',
              filter: 'blur(35px)',
              animationDelay: '1s'
            }}
          ></div>
        </div>
        
        <div className="relative z-10 max-w-4xl mx-auto">
          {/* Hero Badge */}
          <div 
            className="inline-flex items-center px-4 py-2 rounded-full border mb-8 backdrop-blur-sm animate-fade-in-up"
            style={{
              backgroundColor: isDark ? 'rgba(145, 217, 249, 0.15)' : 'rgba(145, 217, 249, 0.12)',
              borderColor: isDark ? 'rgba(145, 217, 249, 0.3)' : 'rgba(145, 217, 249, 0.25)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              animationDelay: '0.2s',
              animationFillMode: 'both'
            }}
          >
            <div 
              className="w-2 h-2 rounded-full mr-2"
              style={{
                backgroundColor: '#91D9F9'
              }}
            ></div>
            <span 
              className="text-sm font-medium"
              style={{
                color: isDark ? '#d1d5db' : '#6b7280'
              }}
            >
              Now Live - Join 1000+ Students
            </span>
          </div>
          
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold mb-8 leading-tight">
            <span 
              className="animate-fade-in-up"
              style={{ 
                color: isDark ? '#ffffff' : '#000000',
                animationDelay: '0.4s',
                animationFillMode: 'both'
              }}
            >
              Building the future
            </span>
            <br />
            <span 
              className="animate-fade-in-up relative"
              style={{ 
                color: isDark ? '#ffffff' : '#000000',
                animationDelay: '0.6s',
                animationFillMode: 'both'
              }}
            >
              at Emmaus.
              {/* Accent underline with brand colors */}
              <div 
                className="absolute -bottom-2 left-0 h-1 rounded-full animate-fade-in-up"
                style={{
                  background: 'linear-gradient(90deg, #91D9F9 0%, #E6C9F1 100%)',
                  width: '100%',
                  animationDelay: '0.8s',
                  animationFillMode: 'both'
                }}
              ></div>
            </span>
          </h1>
          
          <p 
            className="text-xl sm:text-2xl mb-12 max-w-3xl mx-auto leading-relaxed animate-fade-in-up"
            style={{
              color: isDark ? '#ffffff' : '#000000',
              animationDelay: '0.8s',
              animationFillMode: 'both'
            }}
          >
            Emmaus is the future of guidance in the world of education while supporting companies in strengthening their talent pipelines and workforce development.
          </p>
          
          
          {/* Email Signup */}
          <div className="max-w-md mx-auto animate-fade-in-up" style={{ animationDelay: '1s', animationFillMode: 'both' }}>
            <form onSubmit={handleEmailSubscription}>
              <div className="relative">
              <input 
                type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email" 
                  disabled={isSubscribing}
                  autoComplete="off"
                  className={`w-full pl-4 pr-32 py-3 border rounded-lg focus:outline-none transition-all duration-200 text-base backdrop-blur-sm ${
                    subscriptionStatus === 'error' 
                      ? 'border-red-300 focus:border-red-500' 
                      : 'focus:ring-2 focus:ring-blue-500'
                  } ${isSubscribing ? 'opacity-50' : ''}`}
                  style={{
                    backgroundColor: isDark ? 'rgba(31, 41, 55, 0.6)' : 'rgba(255, 255, 255, 0.6)',
                    color: isDark ? '#ffffff' : '#111827',
                    borderColor: subscriptionStatus === 'error' ? undefined : (isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(209, 213, 219, 0.3)'),
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)'
                  }}
                />
                <button 
                  type="submit"
                  disabled={isSubscribing || !email}
                  className={`get-notified-btn absolute right-1 top-1/2 transform -translate-y-1/2 px-4 py-2 rounded-md transition-all duration-200 text-sm font-medium backdrop-blur-sm ${
                    subscriptionStatus === 'success'
                      ? 'bg-green-500 hover:bg-green-600 text-white'
                      : `hover:opacity-90 ${isDark ? 'btn-light-bg' : 'btn-dark-bg'}`
                  } ${(!email || isSubscribing) ? 'cursor-not-allowed' : ''}`}
                  style={{
                    background: subscriptionStatus === 'success' ? undefined : (isDark ? '#ffffff' : 'rgba(17, 24, 39, 0.9)'),
                    color: subscriptionStatus === 'success' ? undefined : (isDark ? '#000000' : '#ffffff'),
                    backdropFilter: 'blur(10px)',
                    WebkitBackdropFilter: 'blur(10px)',
                    border: subscriptionStatus === 'success' ? undefined : `1px solid ${isDark ? 'rgba(0, 0, 0, 0.1)' : 'rgba(17, 24, 39, 0.2)'}`,
                    opacity: (!email || isSubscribing) ? 1 : 1,
                    filter: (!email || isSubscribing) ? 'grayscale(10%) brightness(0.98)' : 'none'
                  }}
                >
                  {isSubscribing ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : subscriptionStatus === 'success' ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    'Get Notified'
                  )}
              </button>
            </div>
            </form>
            
            {/* Status Messages */}
            {subscriptionStatus === 'success' && (
              <p className="text-sm text-green-500 mt-3 text-center">
                ✓ Successfully subscribed! We'll keep you updated.
              </p>
            )}
            
            {subscriptionStatus === 'error' && (
              <p className="text-sm text-red-400 mt-3 text-center">
                {errorMessage}
              </p>
            )}
            
            {subscriptionStatus === 'idle' && (
              <p 
                className="text-sm mt-3 text-center"
                style={{
                  color: isDark ? '#9ca3af' : '#6b7280'
                }}
              >
              By submitting, you agree to receive updates about Emmaus. Unsubscribe anytime.
            </p>
            )}
          </div>
        </div>
      </section>

      {/* Section 2 - How Emmaus Works */}
      <section 
        id="features" 
        className="px-4 sm:px-6 py-20 sm:py-32"
        style={{
          backgroundColor: isDark ? '#111827' : '#ffffff'
        }}
      >
        <div className="max-w-6xl mx-auto">
          <div 
            data-index="0"
            className={`text-center mb-16 transition-all duration-700 ease-out ${
              visibleCards.has(0) 
                ? 'opacity-100 translate-y-0' 
                : 'opacity-0 translate-y-8'
            }`}
          >
            <h2 
              className="text-4xl sm:text-5xl font-bold mb-6"
              style={{
                color: isDark ? '#ffffff' : '#000000'
              }}
            >
              Why Choose Emmaus
            </h2>
            <p 
              className="text-xl max-w-3xl mx-auto leading-relaxed"
              style={{
                color: isDark ? '#ffffff' : '#000000'
              }}
            >
              Empowering both individuals and organizations with intelligent guidance and data-driven insights
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div 
              data-index="1"
              className={`text-center transition-all duration-800 ease-out delay-100 ${
                visibleCards.has(1) 
                  ? 'opacity-100 translate-y-0 scale-100' 
                  : 'opacity-0 translate-y-12 scale-95'
              }`}
            >
              <div 
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm"
              style={{
                  backgroundColor: isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(248, 250, 252, 0.6)',
                  border: `1px solid ${isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(226, 232, 240, 0.3)'}`,
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)'
                }}
              >
                <svg className="w-8 h-8" style={{ color: isDark ? '#60a5fa' : '#3b82f6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 
                className="text-xl font-semibold mb-4"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Guidance 24/7
              </h3>
              <p 
                className="leading-relaxed"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Round-the-clock support and personalized guidance for students and professionals
              </p>
            </div>
            
            <div 
              data-index="2"
              className={`text-center transition-all duration-800 ease-out delay-200 ${
                visibleCards.has(2) 
                  ? 'opacity-100 translate-y-0 scale-100' 
                  : 'opacity-0 translate-y-12 scale-95'
              }`}
            >
              <div 
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm"
                style={{
                  backgroundColor: isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(248, 250, 252, 0.6)',
                  border: `1px solid ${isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(226, 232, 240, 0.3)'}`,
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)'
                }}
              >
                <svg className="w-8 h-8" style={{ color: isDark ? '#60a5fa' : '#3b82f6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h3 
                className="text-xl font-semibold mb-4"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Real-time Job & Eligibility Data
              </h3>
              <p 
                className="leading-relaxed"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Live market insights and eligibility tracking for informed career decisions
              </p>
            </div>
            
            <div 
              data-index="3"
              className={`text-center transition-all duration-800 ease-out delay-300 ${
                visibleCards.has(3) 
                  ? 'opacity-100 translate-y-0 scale-100' 
                  : 'opacity-0 translate-y-12 scale-95'
              }`}
            >
              <div 
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm"
                style={{
                  backgroundColor: isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(248, 250, 252, 0.6)',
                  border: `1px solid ${isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(226, 232, 240, 0.3)'}`,
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)'
                }}
              >
                <svg className="w-8 h-8" style={{ color: isDark ? '#60a5fa' : '#3b82f6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 
                className="text-xl font-semibold mb-4"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Build Your Talent Pipeline
              </h3>
              <p 
                className="leading-relaxed"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Comprehensive tools for companies to identify, nurture, and retain top talent
              </p>
            </div>
          </div>
          
          <div 
            className="mt-16 p-6 rounded-2xl text-center"
            style={{
              backgroundColor: isDark ? '#1f2937' : '#f8fafc',
              border: `1px solid ${isDark ? '#374151' : '#e2e8f0'}`
            }}
          >
            <p 
              className="text-sm"
              style={{
                color: isDark ? '#9ca3af' : '#6b7280'
              }}
            >
              All data is securely processed and compliant with EU law.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3 - Mission & Investment */}
      <section 
        className="px-4 sm:px-6 py-20 sm:py-32"
        style={{
          backgroundColor: isDark ? '#111827' : '#ffffff'
        }}
      >
        <div className="max-w-6xl mx-auto">
          {/* Our Mission */}
          <div 
            data-index="4"
            className={`text-center mb-20 transition-all duration-700 ease-out ${
              visibleCards.has(4) 
                ? 'opacity-100 translate-y-0' 
                : 'opacity-0 translate-y-8'
            }`}
          >
            <h2 
              className="text-4xl sm:text-5xl font-bold mb-8"
              style={{
                color: isDark ? '#ffffff' : '#000000'
              }}
            >
              Our Mission
            </h2>
            <p 
              className="text-xl max-w-4xl mx-auto leading-relaxed"
              style={{
                color: isDark ? '#ffffff' : '#000000'
              }}
            >
              Emmaus bridges the gap between education and career success. We believe everyone deserves personalized guidance, and every company should get access to exceptional talent.
            </p>
          </div>

          {/* Recent Investment */}
          <div 
            data-index="5"
            className={`max-w-4xl mx-auto transition-all duration-700 ease-out delay-200 ${
              visibleCards.has(5) 
                ? 'opacity-100 translate-y-0' 
                : 'opacity-0 translate-y-8'
            }`}
          >
            <div 
              className="p-8 rounded-2xl backdrop-blur-sm"
              style={{
                backgroundColor: isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(255, 255, 255, 0.6)',
                borderColor: isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(229, 231, 235, 0.3)',
                border: '1px solid',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)'
              }}
            >
              <h3 
                className="text-3xl font-bold mb-6 text-center"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Recent Investment
              </h3>
              <p 
                className="text-lg text-center mb-8 leading-relaxed"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                We are proud to announce that we have secured an investment at a valuation of 2 million euros, enabling us to start our mission of transforming education guidance.
              </p>
              
              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div 
                    className="text-3xl font-bold mb-2"
                    style={{
                      color: isDark ? '#60a5fa' : '#3b82f6'
                    }}
                  >
                    €2M
                  </div>
                  <div 
                    className="text-sm"
                    style={{
                      color: isDark ? '#ffffff' : '#000000'
                    }}
                  >
                    Valuation
                  </div>
                </div>
                <div className="text-center">
                  <div 
                    className="text-3xl font-bold mb-2"
                    style={{
                      color: isDark ? '#60a5fa' : '#3b82f6'
                    }}
                  >
                    1K+
                  </div>
                  <div 
                    className="text-sm"
                    style={{
                      color: isDark ? '#ffffff' : '#000000'
                    }}
                  >
                    Students
                  </div>
                </div>
                <div className="text-center">
                  <div 
                    className="text-3xl font-bold mb-2"
                    style={{
                      color: isDark ? '#60a5fa' : '#3b82f6'
                    }}
                  >
                    400+
                  </div>
                  <div 
                    className="text-sm"
                    style={{
                      color: isDark ? '#ffffff' : '#000000'
                    }}
                  >
                    Companies
                  </div>
                </div>
                <div className="text-center">
                  <div 
                    className="text-3xl font-bold mb-2"
                    style={{
                      color: isDark ? '#60a5fa' : '#3b82f6'
                    }}
                  >
                    1
                  </div>
                  <div 
                    className="text-sm"
                    style={{
                      color: isDark ? '#ffffff' : '#000000'
                    }}
                  >
                    Awards
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Quote Section */}
      <section 
        className="px-4 sm:px-6 py-20 sm:py-32"
        style={{
          backgroundColor: isDark ? '#111827' : '#ffffff'
        }}
      >
        <div className="max-w-4xl mx-auto text-center">
          <div 
            data-index="4"
            className={`transition-all duration-700 ease-out ${
              visibleCards.has(4) 
                ? 'opacity-100 translate-y-0' 
                : 'opacity-0 translate-y-8'
            }`}
          >
            <blockquote 
              className="text-2xl sm:text-3xl md:text-4xl font-medium italic mb-8 leading-relaxed"
              style={{
                color: isDark ? '#ffffff' : '#000000'
              }}
            >
              "We're not just building a platform—we're creating the infrastructure for the future of talent development."
            </blockquote>
            <cite 
              className="text-lg"
              style={{
                color: isDark ? '#ffffff' : '#000000'
              }}
            >
              John Legend, Founder & CEO @ Emmaus
            </cite>
          </div>
        </div>
      </section>

      {/* Trusted by Professionals Section */}
      <section 
        className="px-4 sm:px-6 py-20 sm:py-32"
        style={{
          backgroundColor: isDark ? '#111827' : '#ffffff'
        }}
      >
        <div className="max-w-6xl mx-auto">
          <div 
            data-index="5"
            className={`text-center mb-16 transition-all duration-700 ease-out ${
              visibleCards.has(5) 
                ? 'opacity-100 translate-y-0' 
                : 'opacity-0 translate-y-8'
            }`}
          >
            <h2 
              className="text-4xl sm:text-5xl font-bold mb-6"
              style={{
                color: isDark ? '#ffffff' : '#000000'
              }}
            >
              Trusted by Professionals
            </h2>
            <p 
              className="text-xl max-w-3xl mx-auto leading-relaxed"
              style={{
                color: isDark ? '#ffffff' : '#000000'
              }}
            >
              Our platform is built with enterprise-grade security and compliance standards
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div 
              data-index="6"
              className={`text-center transition-all duration-700 ease-out delay-100 ${
                visibleCards.has(6) 
                  ? 'opacity-100 translate-y-0' 
                  : 'opacity-0 translate-y-8'
              }`}
            >
              <div 
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm"
                style={{
                  backgroundColor: isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(248, 250, 252, 0.6)',
                  border: `1px solid ${isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(226, 232, 240, 0.3)'}`,
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)'
                }}
              >
                <svg className="w-8 h-8" style={{ color: isDark ? '#60a5fa' : '#3b82f6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 
                className="text-xl font-semibold mb-4"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Trusted & Secure
              </h3>
              <p 
                className="leading-relaxed"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Enterprise-grade security with full GDPR compliance and data protection
              </p>
            </div>
            
            <div 
              data-index="7"
              className={`text-center transition-all duration-700 ease-out delay-200 ${
                visibleCards.has(7) 
                  ? 'opacity-100 translate-y-0' 
                  : 'opacity-0 translate-y-8'
              }`}
            >
              <div 
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm"
                style={{
                  backgroundColor: isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(248, 250, 252, 0.6)',
                  border: `1px solid ${isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(226, 232, 240, 0.3)'}`,
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)'
                }}
              >
                <svg className="w-8 h-8" style={{ color: isDark ? '#60a5fa' : '#3b82f6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h3 
                className="text-xl font-semibold mb-4"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                AI LLM Powered
              </h3>
              <p 
                className="leading-relaxed"
                style={{
                  color: isDark ? '#ffffff' : '#000000'
                }}
              >
                Advanced artificial intelligence providing personalized guidance and insights
              </p>
            </div>
            
            <div 
              data-index="8"
              className={`text-center transition-all duration-700 ease-out delay-300 ${
                visibleCards.has(8) 
                  ? 'opacity-100 translate-y-0' 
                  : 'opacity-0 translate-y-8'
              }`}
            >
              <div 
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm"
                style={{
                  backgroundColor: isDark ? 'rgba(31, 41, 55, 0.4)' : 'rgba(248, 250, 252, 0.6)',
                  border: `1px solid ${isDark ? 'rgba(55, 65, 81, 0.3)' : 'rgba(226, 232, 240, 0.3)'}`,
                  backdropFilter: 'blur(10px)',
                  WebkitBackdropFilter: 'blur(10px)'
                }}
              >
                <svg className="w-8 h-8" style={{ color: isDark ? '#60a5fa' : '#3b82f6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 
                className="text-xl font-semibold mb-4"
                style={{
                  color: isDark ? '#ffffff' : '#111827'
                }}
              >
                Data Driven
              </h3>
              <p 
                className="leading-relaxed"
                style={{
                  color: isDark ? '#d1d5db' : '#6b7280'
                }}
              >
                Real-time analytics and insights to make informed career and hiring decisions
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer 
        className="px-4 sm:px-6 py-16 sm:py-20"
        style={{
          backgroundColor: isDark ? '#111827' : '#ffffff',
          borderTop: `1px solid ${isDark ? '#374151' : '#e5e7eb'}`
        }}
      >
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12">
            <div>
              <h4 
                className="text-2xl font-bold mb-6"
                style={{
                  color: isDark ? '#ffffff' : '#111827'
                }}
              >
                Emmaus
              </h4>
              <p 
                className="text-base leading-relaxed mb-6"
                  style={{
                  color: isDark ? '#d1d5db' : '#6b7280'
                  }}
                >
                Building the future of study and career guidance
              </p>
                </div>
            
            <div>
              <h5 
                className="font-semibold mb-4 text-lg"
                  style={{
                  color: isDark ? '#ffffff' : '#111827'
                }}
              >
                Features
              </h5>
              <ul className="space-y-3 text-sm">
                <li style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>Trusted & Secure</li>
                <li style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>GDPR Compliant</li>
                <li style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>AI LLM Powered</li>
              </ul>
            </div>
            
            <div>
              <h5 
                className="font-semibold mb-4 text-lg"
                style={{
                  color: isDark ? '#ffffff' : '#111827'
                }}
              >
                Legal
              </h5>
              <ul className="space-y-3 text-sm">
                <li><a href="/privacy" className="hover:opacity-70 transition-colors" style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>Privacy</a></li>
                <li><a href="/terms" className="hover:opacity-70 transition-colors" style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>Terms</a></li>
                <li><a href="/contact" className="hover:opacity-70 transition-colors" style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>Contact</a></li>
              </ul>
            </div>
            
            <div>
              <h5 
                className="font-semibold mb-4 text-lg"
                style={{
                  color: isDark ? '#ffffff' : '#111827'
                }}
              >
                Company
              </h5>
              <ul className="space-y-3 text-sm">
                <li><a href="/privacy" className="hover:opacity-70 transition-colors" style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>Privacy Policy</a></li>
                <li><a href="/terms" className="hover:opacity-70 transition-colors" style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>Terms of Service</a></li>
                <li><a href="/contact" className="hover:opacity-70 transition-colors" style={{ color: isDark ? '#d1d5db' : '#6b7280' }}>Contact Us</a></li>
              </ul>
            </div>
          </div>
          
          <div 
            className="border-t mt-8 sm:mt-12 pt-6 sm:pt-8 text-center text-sm"
            style={{
              borderColor: isDark ? '#374151' : '#e5e7eb',
              color: isDark ? '#9ca3af' : '#6b7280'
            }}
          >
            <p>© 2024 Emmaus AB. All rights reserved.</p>
          </div>
        </div>
      </footer>
      
      {/* CSS Animations */}
      <style jsx>{`
        @keyframes fade-in {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fade-in-up {
          0% {
            opacity: 0;
            transform: translateY(30px) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        
        @keyframes float-gentle {
          0%, 100% {
            transform: translateY(0px) translateX(0px);
          }
          25% {
            transform: translateY(-10px) translateX(5px);
          }
          50% {
            transform: translateY(-5px) translateX(-3px);
          }
          75% {
            transform: translateY(-15px) translateX(2px);
          }
        }
        
        @keyframes slide-in-left {
          0% {
            opacity: 0;
            transform: translateX(-50px);
          }
          100% {
            opacity: 1;
            transform: translateX(0);
          }
        }
        
        @keyframes slide-in-right {
          0% {
            opacity: 0;
            transform: translateX(50px);
          }
          100% {
            opacity: 1;
            transform: translateX(0);
          }
        }
        
        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }
        
        .animate-fade-in-up {
          animation: fade-in-up 0.8s ease-out forwards;
          opacity: 0;
        }
        
        .animate-float-gentle {
          animation: float-gentle 8s ease-in-out infinite;
        }
        
        .animate-slide-in-left {
          animation: slide-in-left 0.8s ease-out;
        }
        
        .animate-slide-in-right {
          animation: slide-in-right 0.8s ease-out;
        }
        
        /* Smooth scroll behavior */
        html {
          scroll-behavior: smooth;
        }
        
        /* Prevent browser autofill UI interference */
        input[type="email"]::-webkit-credentials-auto-fill-button {
          display: none !important;
        }
        
        input[type="email"]::-webkit-strong-password-auto-fill-button {
          display: none !important;
        }
        
        input[type="email"]::-webkit-caps-lock-indicator {
          display: none !important;
        }
      `}</style>
    </div>
  );
};

export default LandingPage;
