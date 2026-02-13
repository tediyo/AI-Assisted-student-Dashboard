import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const SavedJobs = () => {
  const navigate = useNavigate();
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load saved jobs from localStorage
    const saved = localStorage.getItem('savedJobs');
    if (saved) {
      setSavedJobs(JSON.parse(saved));
    }
    setLoading(false);
  }, []);

  const removeSavedJob = (jobId) => {
    const updatedJobs = savedJobs.filter(j => j.id !== jobId);
    setSavedJobs(updatedJobs);
    localStorage.setItem('savedJobs', JSON.stringify(updatedJobs));
  };

  if (loading) {
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading saved jobs...</p>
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
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Saved Jobs</h1>
          <p className="text-gray-600">All your saved jobs will be here</p>
        </div>

        {savedJobs.length === 0 ? (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 text-center">
            <div className="text-gray-400 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
            </div>
            <p className="text-gray-600 text-lg mb-2">No saved jobs yet</p>
            <p className="text-gray-500">Start exploring job listings and save the ones you're interested in!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedJobs.map((job) => (
              <div
                key={job.id}
                className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow relative"
              >
                {/* Remove Icon - Top Right */}
                <button
                  onClick={() => removeSavedJob(job.id)}
                  className="absolute top-3 right-3 p-1 rounded-full text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors"
                >
                  <svg className="w-4 h-4" fill="currentColor" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>

                {/* Employment Type Label */}
                <div className="mb-2">
                  <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full font-medium">
                    {typeof job.employment_type === 'string' ? job.employment_type : 'Full-time'}
                  </span>
                </div>

                <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 pr-8">
                  {typeof job.headline === 'string' ? job.headline : 'No title available'}
                </h3>
                
                <p className="text-sm text-gray-600 mb-2">
                  {typeof job.employer?.name === 'string' ? job.employer.name : 'No employer information'}
                </p>

                <div className="space-y-1 text-xs text-gray-500">
                  <p><span className="font-medium">Location:</span> {typeof job.workplace_address?.municipality === 'string' ? job.workplace_address.municipality : 'N/A'}, {typeof job.workplace_address?.region === 'string' ? job.workplace_address.region : 'N/A'}</p>
                  <p><span className="font-medium">Type:</span> {typeof job.working_hours_type === 'string' ? job.working_hours_type : 'N/A'}</p>
                  {job.salary_description && (
                    <p><span className="font-medium">Salary:</span> {typeof job.salary_description === 'string' ? job.salary_description : 'N/A'}</p>
                  )}
                  {job.application_deadline && (
                    <p><span className="font-medium">Deadline:</span> {new Date(job.application_deadline).toLocaleDateString()}</p>
                  )}
                  {job.workplace_address?.remote && (
                    <p><span className="font-medium">Remote:</span> Yes</p>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => navigate(`/dashboard/career/job/${job.id}`)}
                    className="text-sm text-gray-900 hover:text-gray-700 transition-colors"
                  >
                    View Details →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SavedJobs;
