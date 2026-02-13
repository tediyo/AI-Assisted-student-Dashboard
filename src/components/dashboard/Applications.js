import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';

const Applications = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadUserData();
  }, []);

  useEffect(() => {
    if (user?._id) {
      fetchApplications();
    }
  }, [user, currentPage, statusFilter]);

  const loadUserData = () => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
    }
  };

  const fetchApplications = async () => {
    if (!user?._id) {
      console.log('No user ID available for fetching applications');
      setLoading(false);
      return;
    }
    
    console.log('Fetching applications for user:', user._id);
    
    try {
      setLoading(true);
      const data = await api.getUserApplications(user._id, currentPage, 10, statusFilter);
      console.log('Applications response:', data);
      
      if (data.success) {
        setApplications(data.data.applications || []);
        setTotalPages(data.data.pagination?.totalPages || 1);
        console.log('Applications set:', data.data.applications);
      } else {
        console.error('Failed to fetch applications:', data.message);
        setApplications([]);
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-50 text-yellow-700 border border-yellow-200';
      case 'submitted':
        return 'bg-blue-50 text-blue-700 border border-blue-200';
      case 'accepted':
        return 'bg-green-50 text-green-700 border border-green-200';
      case 'rejected':
        return 'bg-red-50 text-red-700 border border-red-200';
      default:
        return 'bg-gray-50 text-gray-700 border border-gray-200';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-4">
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 mb-6">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-3 bg-gray-200 rounded w-full"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 overflow-y-auto">
      <div className="max-w-6xl mx-auto p-4 pb-20">
        {/* Back Button */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-3 mb-4">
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

        {/* Header with Filter */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-gray-900">My Applications</h1>
            
            {/* Status Filter */}
            <div className="flex items-center gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-white/50 border border-gray-200 rounded-full text-sm focus:outline-none focus:border-gray-400 transition-colors"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="submitted">Submitted</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
          <p className="text-gray-600">Track all your program applications here</p>
        </div>

        {applications.length === 0 ? (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-8 text-center">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-gray-600 text-lg mb-2">No applications yet</p>
            <p className="text-gray-500">Start applying to programs from your saved list!</p>
          </div>
        ) : (
          <>
            {/* Applications Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {applications.map((application) => (
                <div
                  key={application._id}
                  onClick={() => navigate(`/dashboard/education/program/${application.programId}`)}
                  className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer h-full flex flex-col hover:scale-[1.02]"
                >
                  {/* Status Badge */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${getStatusColor(application.status)}`}>
                      {application.status.charAt(0).toUpperCase() + application.status.slice(1)}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatDate(application.appliedAt)}
                    </span>
                  </div>

                  {/* Program Info */}
                  <h3 className="font-semibold text-gray-900 mb-3 line-clamp-2 flex-grow">
                    {application.programTitle}
                  </h3>
                  
                  {/* Program Details */}
                  <div className="space-y-1 text-xs text-gray-500 mb-3">
                    {application.programData?.education?.credits && (
                      <p><span className="font-medium">Credits:</span> {application.programData.education.credits}</p>
                    )}
                    {application.programData?.education?.paceOfStudy && (
                      <p><span className="font-medium">Pace:</span> {application.programData.education.paceOfStudy}%</p>
                    )}
                    {application.programData?.location?.municipality && (
                      <p><span className="font-medium">Location:</span> {application.programData.location.municipality}</p>
                    )}
                  </div>

                  {/* School name at bottom */}
                  <div className="flex items-center gap-2 mt-auto pt-2">
                    <p className="text-sm text-gray-600 font-medium">
                      {application.providerName}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 bg-white/50 border border-gray-200 rounded-full text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/70 transition-colors"
                  >
                    Previous
                  </button>
                  
                  <span className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </span>
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 bg-white/50 border border-gray-200 rounded-full text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/70 transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Applications;
