import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import CustomPopup from '../ui/CustomPopup';

const SavedPrograms = () => {
  const navigate = useNavigate();
  const [savedPrograms, setSavedPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [qualificationChecked, setQualificationChecked] = useState(false);

  // Popup states
  const [popup, setPopup] = useState({
    isOpen: false,
    type: 'info',
    title: '',
    message: '',
    onConfirm: null,
    showCancel: false,
    confirmText: 'OK',
    cancelText: 'Cancel'
  });

  // Function to show popup
  const showPopup = (config) => {
    setPopup({
      isOpen: true,
      type: config.type || 'info',
      title: config.title || 'Notice',
      message: config.message || '',
      onConfirm: config.onConfirm || null,
      showCancel: config.showCancel || false,
      confirmText: config.confirmText || 'OK',
      cancelText: config.cancelText || 'Cancel'
    });
  };

  // Function to close popup
  const closePopup = () => {
    setPopup(prev => ({ ...prev, isOpen: false }));
  };

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    if (user?._id) {
      fetchSavedPrograms();
    }
  }, [user]);

  const loadUserData = () => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
    }
  };

  // Function to check qualifications for all programs
  const checkQualifications = () => {
    setQualificationChecked(true);
    // Here you would typically call an API to check qualifications
    console.log('Checking qualifications for all saved programs...');
  };

  // Function to handle applying to a program
  const handleApplyToProgram = async (savedProgram) => {
    if (!user?._id) {
      showPopup({
        type: 'warning',
        title: 'Login Required',
        message: 'Please log in to apply to programs.',
        confirmText: 'OK'
      });
      return;
    }

    const program = savedProgram.education;
    
    try {
      const response = await api.applyToProgram(
        user._id,
        program, // Full program data
        savedProgram.educationId, // Program ID
        program?.title || 'Unknown Program', // Program title
        program?.provider || 'Unknown Provider' // Provider name
      );

      if (response.success) {
        showPopup({
          type: 'success',
          title: 'Application Submitted',
          message: 'Your application has been submitted successfully!',
          confirmText: 'OK'
        });
        console.log('Application submitted:', response.data);
      } else {
        showPopup({
          type: 'error',
          title: 'Application Failed',
          message: response.message || 'Failed to submit application. Please try again.',
          confirmText: 'OK'
        });
      }
    } catch (error) {
      console.error('Error applying to program:', error);
      showPopup({
        type: 'error',
        title: 'Application Error',
        message: 'Failed to submit application. Please try again.',
        confirmText: 'OK'
      });
    }
  };

  // Function to handle bulk apply
  const handleBulkApply = async () => {
    if (!user?._id) {
      showPopup({
        type: 'warning',
        title: 'Login Required',
        message: 'Please log in to apply to programs.',
        confirmText: 'OK'
      });
      return;
    }

    if (savedPrograms.length === 0) {
      showPopup({
        type: 'warning',
        title: 'No Programs',
        message: 'No saved programs to apply to. Please save some programs first.',
        confirmText: 'OK'
      });
      return;
    }

    const qualifiedPrograms = savedPrograms.filter(program => 
      qualificationChecked ? isQualified(program.educationId) : true
    );

    if (qualifiedPrograms.length === 0) {
      showPopup({
        type: 'warning',
        title: 'No Qualified Programs',
        message: 'No qualified programs to apply to. Please check qualification requirements.',
        confirmText: 'OK'
      });
      return;
    }

    // Show confirmation popup for bulk apply
    showPopup({
      type: 'confirm',
      title: 'Bulk Apply Confirmation',
      message: `Are you sure you want to apply to ${qualifiedPrograms.length} program(s)?`,
      showCancel: true,
      confirmText: 'Apply to All',
      cancelText: 'Cancel',
      onConfirm: async () => {
        closePopup();
        
        let successCount = 0;
        let failCount = 0;

        for (const savedProgram of qualifiedPrograms) {
          try {
            const program = savedProgram.education;
            const response = await api.applyToProgram(
              user._id,
              program,
              savedProgram.educationId,
              program?.title || 'Unknown Program',
              program?.provider || 'Unknown Provider'
            );

            if (response.success) {
              successCount++;
            } else {
              failCount++;
              console.error('Failed to apply to:', program?.title, response.message);
            }
          } catch (error) {
            failCount++;
            console.error('Error applying to program:', error);
          }
        }

        showPopup({
          type: successCount > 0 ? 'success' : 'error',
          title: 'Bulk Application Complete',
          message: `Applications completed: ${successCount} successful, ${failCount} failed`,
          confirmText: 'OK'
        });
      }
    });
  };

  // Random qualification checker (for now)
  const isQualified = (programId) => {
    // Simple hash function to make it consistent for the same program
    let hash = 0;
    const id = programId.toString();
    for (let i = 0; i < id.length; i++) {
      hash = ((hash << 5) - hash) + id.charCodeAt(i);
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash) % 2 === 0; // Returns true/false randomly but consistently
  };

  const fetchSavedPrograms = async () => {
    if (!user?._id) {
      console.log('No user ID available for fetching saved programs');
      setLoading(false);
      return;
    }
    
    console.log('Fetching saved programs for user:', user._id);
    
    try {
      const data = await api.getSavedEducationPrograms(user._id);
      console.log('Saved programs response:', data);
      
      if (data.success) {
        const programs = data.data?.savedEducations || [];
        if (Array.isArray(programs)) {
          setSavedPrograms(programs);
          console.log('Saved programs set:', programs);
        } else {
          console.log('API returned non-array data:', programs);
          setSavedPrograms([]);
        }
      } else {
        console.log('API request failed:', data.message);
        setSavedPrograms([]);
      }
    } catch (err) {
      console.error('Failed to fetch saved programs:', err);
    } finally {
      setLoading(false);
    }
  };

  const removeSavedProgram = async (programId, programTitle) => {
    if (!user?._id) return;
    
    // Show confirmation popup
    showPopup({
      type: 'confirm',
      title: 'Delete Saved Program',
      message: `Are you sure you want to remove "${programTitle}" from your saved programs? This action cannot be undone.`,
      showCancel: true,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      onConfirm: async () => {
        closePopup();
        try {
          const data = await api.deleteSavedEducationProgram(user._id, programId);
          
          if (data.success) {
            setSavedPrograms(prev => prev.filter(p => p.educationId !== programId));
            showPopup({
              type: 'success',
              title: 'Program Removed',
              message: `"${programTitle}" has been successfully removed from your saved programs.`,
              confirmText: 'OK'
            });
          } else {
            showPopup({
              type: 'error',
              title: 'Delete Failed',
              message: 'Failed to remove the program from your saved list. Please try again.',
              confirmText: 'OK'
            });
          }
        } catch (err) {
          console.error('Failed to remove saved program:', err);
          showPopup({
            type: 'error',
            title: 'Delete Failed',
            message: 'An error occurred while removing the program. Please try again.',
            confirmText: 'OK'
          });
        }
      }
    });
  };

  if (loading) {
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading saved programs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 overflow-y-auto">
      <div className="max-w-6xl mx-auto p-4">
        {/* Back Button */}
        <div className="mb-4">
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

        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-bold text-gray-900">Saved Programs</h1>
            <div className="flex items-center gap-3">
              <button
                onClick={checkQualifications}
                className="text-sm bg-gray-900 text-white px-4 py-2 rounded-full hover:bg-gray-800 transition-colors font-medium"
              >
                Check Qualification
              </button>
              <button 
                onClick={handleBulkApply}
                className="text-sm bg-gray-900 text-white px-4 py-2 rounded-full hover:bg-gray-800 transition-colors font-medium"
              >
                Apply
              </button>
            </div>
          </div>
          <p className="text-gray-600">All your saved programs will be here</p>
        </div>

        {savedPrograms.length === 0 ? (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 text-center">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </div>
            <p className="text-gray-600 text-lg mb-2">No saved programs yet</p>
            <p className="text-gray-500">Start exploring education programs and save the ones you're interested in!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedPrograms.map((savedProgram) => {
              const program = savedProgram.education;
              return (
                <div
                  key={savedProgram.educationId}
                  onClick={() => navigate(`/dashboard/education/program/${savedProgram.educationId}`)}
                  className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-200 relative cursor-pointer h-full flex flex-col hover:scale-[1.02]"
                >
                  {/* Remove Icon - Top Right */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeSavedProgram(savedProgram.educationId, savedProgram.education?.title || 'Unknown Program');
                    }}
                    className="absolute top-3 right-3 p-1 rounded-full text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors z-10"
                  >
                    <svg className="w-4 h-4" fill="currentColor" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>

                  {/* Type of School Label */}
                  <div className="mb-2">
                    <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full font-medium">
                      {program?.education?.typeOfSchool && program.education.typeOfSchool.length > 10 
                        ? `${program.education.typeOfSchool.substring(0, 10)}...`
                        : program?.education?.typeOfSchool || 'Education Program'
                      }
                    </span>
                  </div>

                  <h3 className="font-semibold text-gray-900 mb-3 line-clamp-2 pr-8 flex-grow">
                    {program?.title || 'No title available'}
                  </h3>
                  
                  <div className="space-y-1 text-xs text-gray-500 mb-3">
                    <p><span className="font-medium">Location:</span> {program?.location?.municipality || 'N/A'}, {program?.location?.county || 'N/A'}</p>
                    <p><span className="font-medium">Credits:</span> {program?.education?.credits || 'N/A'}</p>
                    <p><span className="font-medium">Pace:</span> {program?.education?.paceOfStudy || 'N/A'}%</p>
                    {program?.education?.distance && (
                      <p><span className="font-medium">Distance:</span> Yes</p>
                    )}
                    {program?.schedule?.semesterStartFrom && (
                      <p><span className="font-medium">Start:</span> {new Date(program.schedule.semesterStartFrom).toLocaleDateString()}</p>
                    )}
                  </div>

                  {/* Qualification Status */}
                  {qualificationChecked && (
                    <div className="mb-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        isQualified(savedProgram.educationId) 
                          ? 'bg-green-50 text-green-700 border border-green-200' 
                          : 'bg-red-50 text-red-700 border border-red-200'
                      }`}>
                        {isQualified(savedProgram.educationId) ? 'Qualified' : 'Not Qualified'}
                      </span>
                    </div>
                  )}

                  {/* School name at bottom */}
                  <div className="flex items-center gap-2 mt-auto pt-2">
                    <p className="text-sm text-gray-600 font-medium">
                      {program?.provider || 'No provider information'}
                    </p>
                  </div>

                  {/* Apply Button - Only show if qualified or qualification not checked */}
                  {(!qualificationChecked || isQualified(savedProgram.educationId)) && (
                    <div className="mt-3">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApplyToProgram(savedProgram);
                        }}
                        className="w-full text-sm bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors font-medium"
                      >
                        Apply to Program
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Custom Popup */}
      <CustomPopup
        isOpen={popup.isOpen}
        onClose={closePopup}
        onConfirm={popup.onConfirm}
        title={popup.title}
        message={popup.message}
        type={popup.type}
        confirmText={popup.confirmText}
        cancelText={popup.cancelText}
        showCancel={popup.showCancel}
      />
    </div>
  );
};

export default SavedPrograms;
