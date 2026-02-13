import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const JobDetails = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDescription, setShowDescription] = useState(false);

  useEffect(() => {
    fetchJobDetails();
  }, [jobId]);

  const fetchJobDetails = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${process.env.REACT_APP_educationServer_PRODUCTION || 'https://public-source-ochre.vercel.app'}/api/careers/job/${jobId}`);
      const data = await response.json();

      if (data.success) {
        setJob(data.data);
      } else {
        setError(data.message || 'Failed to fetch job details');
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

  const safeStringify = (value) => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return value.toString();
    if (typeof value === 'boolean') return value.toString();
    if (value === null || value === undefined) return 'N/A';
    if (typeof value === 'object') {
      // If it's an object, try to extract meaningful data
      if (value.label) return value.label;
      if (value.name) return value.name;
      if (value.title) return value.title;
      if (value.text) return value.text;
      return 'N/A';
    }
    return 'N/A';
  };

  if (loading) {
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg mb-4">{error}</p>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 text-lg mb-4">Job not found</p>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors"
          >
            Go Back
          </button>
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

        {/* Job Header */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
          <div className="mb-2">
            <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full font-medium">
              {safeStringify(job.employment_type)}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{safeStringify(job.headline)}</h1>
          <p className="text-gray-600">{safeStringify(job.employer?.name)}</p>
        </div>

        {/* Basic Information */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Job Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Location</span>
                <div className="text-gray-900 font-medium">
                  {safeStringify(job.workplace_address?.municipality)}, {safeStringify(job.workplace_address?.region)}
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Working Hours</span>
                <div className="text-gray-900 font-medium">{safeStringify(job.working_hours_type)}</div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 py-2">
              <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <div>
                <span className="text-gray-500 text-sm">Published</span>
                <div className="text-gray-900 font-medium">
                  {new Date(job.publication_date).toLocaleDateString()}
                </div>
              </div>
            </div>
            
            {job.application_deadline && (
              <div className="flex items-center gap-3 py-2">
                <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <span className="text-gray-500 text-sm">Application Deadline</span>
                  <div className="text-gray-900 font-medium">
                    {new Date(job.application_deadline).toLocaleDateString()}
                  </div>
                </div>
              </div>
            )}
            
            {job.salary_description && (
              <div className="flex items-center gap-3 py-2">
                <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
                <div>
                  <span className="text-gray-500 text-sm">Salary</span>
                  <div className="text-gray-900 font-medium">{safeStringify(job.salary_description)}</div>
                </div>
              </div>
            )}
            
            {job.workplace_address?.remote && (
              <div className="flex items-center gap-3 py-2">
                <svg className="w-5 h-5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <div>
                  <span className="text-gray-500 text-sm">Remote Work</span>
                  <div className="text-gray-900 font-medium">Yes</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Contact Information</h2>
          <div className="space-y-3 text-sm">
            {job.application_details?.email && (
              <div className="flex justify-between py-1">
                <span className="text-gray-500">Email:</span>
                <a 
                  href={`mailto:${safeStringify(job.application_details.email)}`}
                  className="text-gray-900 font-medium hover:text-gray-700 transition-colors"
                >
                  {safeStringify(job.application_details.email)}
                </a>
              </div>
            )}
            {job.application_details?.url && (
              <div className="flex justify-between py-1">
                <span className="text-gray-500">Application URL:</span>
                <a 
                  href={safeStringify(job.application_details.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-900 font-medium hover:text-gray-700 transition-colors"
                >
                  Apply Online
                </a>
              </div>
            )}
            {job.webpage_url && (
              <div className="flex justify-between py-1">
                <span className="text-gray-500">Company Website:</span>
                <a 
                  href={safeStringify(job.webpage_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-900 font-medium hover:text-gray-700 transition-colors"
                >
                  Visit Website
                </a>
              </div>
            )}
            {job.application_details?.information && (
              <div className="flex justify-between py-1">
                <span className="text-gray-500">Application Info:</span>
                <span className="text-gray-900 font-medium">{safeStringify(job.application_details.information)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Workplace Address */}
        {job.workplace_address && (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Workplace Address</h2>
            <div className="space-y-2 text-sm">
              {job.workplace_address.street_address && (
                <p className="text-gray-700">{safeStringify(job.workplace_address.street_address)}</p>
              )}
              <p className="text-gray-700">
                {safeStringify(job.workplace_address.postcode)} {safeStringify(job.workplace_address.city)}
              </p>
              <p className="text-gray-700">
                {safeStringify(job.workplace_address.municipality)}, {safeStringify(job.workplace_address.region)}
              </p>
              <p className="text-gray-700">{safeStringify(job.workplace_address.country)}</p>
            </div>
          </div>
        )}

        {/* Job Description */}
        {job.description?.text && (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <button
              onClick={() => setShowDescription(true)}
              className="w-full text-left hover:bg-white/10 rounded-2xl p-3 transition-colors"
            >
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Job Description</h2>
              <div className="text-sm text-gray-600 line-clamp-3">
                {formatText(job.description.text)}
              </div>
              <div className="mt-2 text-xs text-gray-500">Click to view full description</div>
            </button>
          </div>
        )}

        {/* Employer Information */}
        {job.employer && (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Employer Information</h2>
            <div className="space-y-2 text-sm">
              <p><span className="font-medium text-gray-700">Company:</span> {safeStringify(job.employer.name)}</p>
              {job.employer.organization_number && (
                <p><span className="font-medium text-gray-700">Organization Number:</span> {safeStringify(job.employer.organization_number)}</p>
              )}
              {job.employer.workplace && (
                <p><span className="font-medium text-gray-700">Workplace:</span> {safeStringify(job.employer.workplace)}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Description Popup Modal */}
      {showDescription && job.description?.text && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowDescription(false)}
        >
          <div 
            className="bg-white rounded-[30px] max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Job Description</h2>
              <button
                onClick={() => setShowDescription(false)}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {formatText(job.description.text)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobDetails;
