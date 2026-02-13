import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import FaviconIcon from '../ui/FaviconIcon';

const ProgramDetails = () => {
  const { programId } = useParams();
  const navigate = useNavigate();
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useStat                  <FaviconIcon 
                    websiteUrl={program.contactInfo.web}
                    className="w-6 h-6"
                    fallbackIcon={
                      <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s1.343-9-3-9m0 18c-1.657 0-3-4.03 3-9s1.343-9 3-9m-9 9a9 9 0 919-9" />
                      </svg>
                    }
                  />ull);
  const [showRequirements, setShowRequirements] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [messageSent, setMessageSent] = useState(false);
  const chatInputRef = useRef(null);

  useEffect(() => {
    fetchProgramDetails();
  }, [programId]);

  const fetchProgramDetails = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${process.env.REACT_APP_educationServer_PRODUCTION || 'https://public-source-ochre.vercel.app'}/api/education/program/${programId}`);
      const data = await response.json();

      if (data.success) {
        setProgram(data.data);
      } else {
        setError(data.message || 'Failed to fetch program details');
      }
    } catch (err) {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const formatText = (text) => {
    if (!text) return '';
    
    // Remove CDATA tags
    let formatted = text.replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1');
    
    // Replace <br> and </br> with line breaks
    formatted = formatted.replace(/<\/?br\s*\/?>/gi, '\n');
    
    // Remove other HTML tags but keep the content
    formatted = formatted.replace(/<[^>]*>/g, '');
    
    // Clean up multiple line breaks
    formatted = formatted.replace(/\n\s*\n/g, '\n\n');
    
    // Trim whitespace
    formatted = formatted.trim();
    
    return formatted;
  };

  const handleChatToggle = () => {
    setShowChat(!showChat);
    if (!showChat) {
      // Focus input when chat opens
      setTimeout(() => {
        if (chatInputRef.current) {
          chatInputRef.current.focus();
        }
      }, 100);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;

    try {
      // Get user data from localStorage or context
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      console.log('User data from localStorage:', userData); // Debug log
      
      if (!userData._id && !userData.id) {
        console.log('No user ID found - userData:', userData); // Debug log
        alert('Please log in to send messages');
        return;
      }

      const messageData = {
        userId: userData._id || userData.id,
        userEmail: userData.email,
        userName: userData.firstName && userData.lastName 
          ? `${userData.firstName} ${userData.lastName}`.trim()
          : userData.email || 'Unknown User',
        programId: program.educationId || programId,
        programTitle: program.studyPathName,
        schoolId: program.providerName ? program.providerName.replace(/\s+/g, '') : 'unknown',
        schoolName: program.providerName,
        message: chatMessage.trim()
      };

      // Send message through endpointsTunnel
      const response = await fetch(`${process.env.REACT_APP_backendServer_PRODUCTION || 'https://endpoints-tunnel.vercel.app'}/api/messages/send-student-message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messageData)
      });

      const result = await response.json();

      if (result.success) {
        console.log('Message sent successfully:', result.data);
        setMessageSent(true);
        setChatMessage('');
        
        // Hide the sent message after 3 seconds and close chat
        setTimeout(() => {
          setMessageSent(false);
          setShowChat(false);
        }, 3000);
      } else {
        console.error('Failed to send message:', result.message);
        alert('Failed to send message. Please try again.');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please check your connection and try again.');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  if (loading) {
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-4">
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 mb-4">
            <div className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-16 mb-4"></div>
              <div className="h-8 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <div className="animate-pulse space-y-3">
              <div className="h-4 bg-gray-200 rounded w-full"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-4">
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 mb-4">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors text-sm mb-4"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <p className="text-red-600">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 overflow-y-auto">
      <div className="max-w-4xl mx-auto p-4 pb-20 space-y-4">
        {/* Back Button */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
        </div>

        {/* Program Header */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
          <div className="mb-3">
            <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full font-medium">
              {program.typeOfSchool}
            </span>
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{program.studyPathName}</h1>
              <p className="text-gray-600">{program.providerName}</p>
            </div>
            <button
              onClick={handleChatToggle}
              className="relative flex items-center justify-center w-10 h-10 bg-white/40 hover:bg-white/60 rounded-xl transition-all duration-300 text-gray-700 hover:text-gray-900 backdrop-blur-sm border border-white/30 hover:border-white/50 shadow-lg hover:shadow-xl group"
              title="Ask about this program"
            >
              {/* Glowing effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-orange-200 to-blue-200 rounded-xl opacity-0 group-hover:opacity-30 transition-opacity duration-300 blur-sm"></div>
              
              {/* Pulsing ring */}
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-orange-300 to-blue-300 animate-ping opacity-20"></div>
              
              <svg className="w-5 h-5 relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              
              {/* Tooltip */}
              <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-3 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                Send message to school
                <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
              </div>
            </button>
          </div>
        </div>

        {/* Basic Information */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Basic Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Credits</span>
                <div className="text-gray-900 font-medium">{program.credits} {program.creditsSystem}</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Pace</span>
                <div className="text-gray-900 font-medium">{program.paceOfStudy}%</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Start Date</span>
                <div className="text-gray-900 font-medium">{new Date(program.semesterStartFrom).toLocaleDateString()}</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Location</span>
                <div className="text-gray-900 font-medium">{program.municipality}, {program.town}</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Distance</span>
                <div className="text-gray-900 font-medium">{program.distance ? 'Yes' : 'No'}</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Time</span>
                <div className="text-gray-900 font-medium">{program.timeOfStudy}</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Student Aid</span>
                <div className="text-gray-900 font-medium">{program.eligibleForStudentAid ? 'Yes' : 'No'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
          <div className="flex flex-wrap gap-3">
            {/* Email */}
            {program.contactInfo?.email && (
              <div className="flex items-center gap-3 bg-white/30 backdrop-blur-sm rounded-xl p-3 min-w-0 flex-1 border border-white/20 hover:border-white/40 transition-all duration-200 group">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 font-medium">Email</p>
                  <a href={`mailto:${program.contactInfo.email}`} className="text-sm text-gray-900 hover:text-blue-600 transition-colors font-medium truncate block">
                    {program.contactInfo.email}
                  </a>
                </div>
              </div>
            )}

            {/* Phone */}
            {program.contactInfo?.telephone && (
              <div className="flex items-center gap-3 bg-white/30 backdrop-blur-sm rounded-xl p-3 min-w-0 flex-1 border border-white/20 hover:border-white/40 transition-all duration-200 group">
                <div className="w-10 h-10 bg-gradient-to-r from-green-100 to-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 font-medium">Phone</p>
                  <a href={`tel:${program.contactInfo.telephone}`} className="text-sm text-gray-900 hover:text-green-600 transition-colors font-medium">
                    {program.contactInfo.telephone}
                  </a>
                </div>
              </div>
            )}

            {/* Website */}
            {program.contactInfo?.web && (
              <div className="flex items-center gap-3 bg-white/30 backdrop-blur-sm rounded-xl p-3 min-w-0 flex-1 border border-white/20 hover:border-white/40 transition-all duration-200 group">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-100 to-violet-100 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 font-medium">Website</p>
                  <a href={program.contactInfo.web} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-900 hover:text-purple-600 transition-colors font-medium truncate block">
                    {program.contactInfo.web.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              </div>
            )}

            {/* Address */}
            {program.contactInfo?.addresses && program.contactInfo.addresses.length > 0 && (
              <div className="flex items-start gap-3 bg-white/30 backdrop-blur-sm rounded-xl p-3 w-full border border-white/20 hover:border-white/40 transition-all duration-200 group">
                <div className="w-10 h-10 bg-gradient-to-r from-orange-100 to-amber-100 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform duration-200">
                  <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 font-medium">Address</p>
                  <div className="text-sm text-gray-900 font-medium">
                    <p>{program.contactInfo.addresses[0].street}</p>
                    <p>{program.contactInfo.addresses[0].zipCode} {program.contactInfo.addresses[0].city}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Requirements */}
        {program.requirements && (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <button
              onClick={() => setShowRequirements(true)}
              className="w-full text-left hover:bg-white/10 rounded-2xl p-3 transition-colors"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Requirements</h2>
              <p className="text-sm text-gray-600 line-clamp-3">{program.requirements}</p>
              <div className="mt-2 text-xs text-gray-500">Click to view full requirements</div>
            </button>
          </div>
        )}

        {/* Description */}
        {program.educationEventDescription && (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Description</h2>
            <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {formatText(program.educationEventDescription)}
            </div>
          </div>
        )}

        {/* Provider Description */}
        {program.providerDescription && (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">About {program.providerName}</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{program.providerDescription}</p>
          </div>
        )}

        {/* Fee Information */}
        {program.fee && (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Fee Information</h2>
            <p className="text-sm text-gray-700">{program.fee}</p>
          </div>
        )}
      </div>

      {/* Requirements Popup Modal */}
      {showRequirements && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowRequirements(false)}
        >
          <div 
            className="bg-white rounded-[30px] max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Requirements</h2>
              <button
                onClick={() => setShowRequirements(false)}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {formatText(program.requirements)}
            </div>
          </div>
        </div>
      )}

      {/* Chat Interface */}
      {showChat && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/20 pointer-events-auto opacity-0 animate-fade-in"
            onClick={handleChatToggle}
          />
          
          {/* Chat Container - Bottom-right for all screens */}
          <div className="absolute bottom-4 right-4 pointer-events-auto w-96 max-w-[calc(100vw-2rem)]">
            <div className="bg-white/95 backdrop-blur-md shadow-2xl overflow-hidden rounded-3xl border border-white/20 transform transition-all duration-500 ease-out animate-slide-in-bottom-right">
              {/* Message Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-orange-100 to-blue-100 rounded-xl flex items-center justify-center">
                    <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900 text-sm">Send Message</h3>
                    <p className="text-xs text-gray-500">Contact {program.providerName}</p>
                  </div>
                </div>
                <button
                  onClick={handleChatToggle}
                  className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                >
                  <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Message Content */}
              <div className="p-4">
                {messageSent ? (
                  <div className="text-center py-8 animate-fade-in">
                    <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center animate-bounce-in">
                      <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Message Sent!</h3>
                    <p className="text-sm text-gray-600">Your message has been sent to <span className="font-medium">{program.providerName}</span></p>
                  </div>
                ) : (
                  <>
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Send a message about:</h4>
                      <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{program.studyPathName}</p>
                    </div>
                    
                    {/* Message Input - Using Chat.js styling */}
                    <form onSubmit={handleSendMessage} className="flex justify-center">
                      <div className="relative max-w-lg w-full">
                        <input
                          ref={chatInputRef}
                          type="text"
                          value={chatMessage}
                          onChange={(e) => setChatMessage(e.target.value)}
                          onKeyPress={handleKeyPress}
                          placeholder="Type your message..."
                          className="w-full px-4 py-2 pr-12 border border-gray-400/70 rounded-full focus:outline-none focus:border-gray-500/80 transition-colors text-sm bg-white/30 backdrop-blur-sm shadow-sm"
                        />
                        <button
                          type="submit"
                          disabled={!chatMessage.trim()}
                          className="absolute right-1 top-1/2 transform -translate-y-1/2 w-8 h-8 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-sm"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </div>
                    </form>
                    
                    <p className="text-xs text-gray-400 mt-3 text-center">Press Enter to send your message to the school</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Custom animations */}
      <style jsx>{`
        @keyframes slide-in-bottom-right {
          0% {
            transform: translateY(100%) translateX(50%) scale(0.8);
            opacity: 0;
          }
          100% {
            transform: translateY(0) translateX(0) scale(1);
            opacity: 1;
          }
        }
        
        @keyframes fade-in {
          0% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }
        
        @keyframes bounce-in {
          0% {
            transform: scale(0);
          }
          50% {
            transform: scale(1.1);
          }
          100% {
            transform: scale(1);
          }
        }
        
        .animate-slide-in-bottom-right {
          animation: slide-in-bottom-right 0.5s ease-out;
        }
        
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
        
        .animate-bounce-in {
          animation: bounce-in 0.6s ease-out;
        }
      `}</style>
    </div>
  );
};

export default ProgramDetails;
