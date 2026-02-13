import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';

const Career = () => {
  const { page = '1' } = useParams();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMunicipality, setSelectedMunicipality] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [selectedOccupation, setSelectedOccupation] = useState('');
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [savedJobs, setSavedJobs] = useState([]);

  // Swedish municipalities
  const municipalities = [
    'Stockholm', 'Göteborg', 'Malmö', 'Uppsala', 'Västerås', 'Örebro', 'Linköping',
    'Helsingborg', 'Jönköping', 'Norrköping', 'Lund', 'Umeå', 'Gävle', 'Borås',
    'Södertälje', 'Halmstad', 'Växjö', 'Eskilstuna', 'Karlstad', 'Östersund'
  ];

  // Swedish regions
  const regions = [
    'Stockholms län', 'Västra Götalands län', 'Skåne län', 'Östergötlands län',
    'Jönköpings län', 'Kronobergs län', 'Kalmar län', 'Gotlands län',
    'Blekinge län', 'Hallands län', 'Värmlands län', 'Örebro län',
    'Västmanlands län', 'Dalarnas län', 'Gävleborgs län', 'Västernorrlands län',
    'Jämtlands län', 'Västerbottens län', 'Norrbottens län'
  ];

  // Occupation fields
  const occupationFields = [
    'IT', 'Healthcare', 'Education', 'Finance', 'Engineering', 'Marketing',
    'Sales', 'Administration', 'Customer Service', 'Manufacturing', 'Retail',
    'Transportation', 'Construction', 'Hospitality', 'Media'
  ];

  useEffect(() => {
    fetchJobs();
    // Load saved jobs from localStorage
    const saved = localStorage.getItem('savedJobs');
    if (saved) {
      setSavedJobs(JSON.parse(saved));
    }
  }, [page, selectedMunicipality, selectedRegion, selectedOccupation, remoteOnly]);

  const fetchJobs = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams({
        limit: '20',
        offset: ((parseInt(page) - 1) * 20).toString()
      });

      if (searchTerm) params.append('q', searchTerm);
      if (selectedMunicipality) params.append('municipality', selectedMunicipality);
      if (selectedRegion) params.append('region', selectedRegion);
      if (selectedOccupation) params.append('occupation_field', selectedOccupation);
      if (remoteOnly) params.append('remote', 'true');

      const data = await api.getCareerJobs(params);

      if (data.success) {
        setJobs(data.data.jobs || []);
        setPagination({
          total: data.data.total || 0,
          currentPage: parseInt(page),
          totalPages: Math.ceil((data.data.total || 0) / 20)
        });
      } else {
        setError(data.message || 'Failed to fetch jobs');
      }
    } catch (err) {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    navigate('/dashboard/career/1');
    fetchJobs();
  };

  const handlePageChange = (newPage) => {
    navigate(`/dashboard/career/${newPage}`);
  };

  const toggleSaveJob = (job) => {
    const isSaved = savedJobs.some(j => j.id === job.id);
    let newSavedJobs;
    
    if (isSaved) {
      newSavedJobs = savedJobs.filter(j => j.id !== job.id);
    } else {
      newSavedJobs = [...savedJobs, job];
    }
    
    setSavedJobs(newSavedJobs);
    localStorage.setItem('savedJobs', JSON.stringify(newSavedJobs));
  };

  const isJobSaved = (jobId) => {
    return savedJobs.some(j => j.id === jobId);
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
      return 'N/A';
    }
    return 'N/A';
  };

  const renderPagination = () => {
    if (!pagination.totalPages) return null;

    const currentPage = parseInt(page);
    const totalPages = pagination.totalPages;
    const pages = [];

    // Show first few pages
    for (let i = 1; i <= Math.min(5, totalPages); i++) {
      pages.push(i);
    }

    // Show current page area
    if (currentPage > 5) {
      pages.push('...');
      for (let i = Math.max(currentPage - 2, 6); i <= Math.min(currentPage + 2, totalPages); i++) {
        if (!pages.includes(i)) pages.push(i);
      }
    }

    // Show last few pages
    if (totalPages > 10) {
      pages.push('...');
      for (let i = Math.max(totalPages - 4, totalPages - 4); i <= totalPages; i++) {
        if (!pages.includes(i)) pages.push(i);
      }
    }

    return (
      <div className="flex justify-center items-center space-x-2 mt-6">
        {pages.map((pageNum, index) => (
          <button
            key={index}
            onClick={() => typeof pageNum === 'number' && handlePageChange(pageNum)}
            className={`px-3 py-1 rounded-full text-sm transition-colors ${
              pageNum === currentPage
                ? 'bg-gray-900 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
            disabled={pageNum === '...'}
          >
            {pageNum}
          </button>
        ))}
      </div>
    );
  };

  const renderSkeletonCards = () => {
    return Array.from({ length: 6 }).map((_, index) => (
      <div key={index} className="bg-white rounded-2xl p-4 shadow-sm animate-pulse">
        <div className="flex justify-between items-start mb-2">
          <div className="h-4 bg-gray-200 rounded-full w-20"></div>
          <div className="w-4 h-4 bg-gray-200 rounded"></div>
        </div>
        <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-3"></div>
        <div className="space-y-2">
          <div className="h-3 bg-gray-200 rounded w-full"></div>
          <div className="h-3 bg-gray-200 rounded w-2/3"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="h-4 bg-gray-200 rounded w-24"></div>
        </div>
      </div>
    ));
  };

  return (
    <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 overflow-y-auto">
      <div className="max-w-6xl mx-auto p-4 pb-20">
        {/* Search and Filters - Disabled for maintenance */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 mb-6 opacity-60">
          <form className="space-y-4 pointer-events-none">
            {/* Search Input and Saved Jobs */}
            <div className="flex gap-3 items-center">
              <div className="relative flex-1 max-w-md">
                <input
                  type="text"
                  value={searchTerm}
                  placeholder="Search job listings..."
                  className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm bg-gray-50 cursor-not-allowed"
                  disabled
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 cursor-not-allowed"
                  disabled
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              
              <button
                type="button"
                className="px-4 py-2 bg-gray-200 text-gray-500 rounded-full text-sm flex items-center gap-2 cursor-not-allowed"
                disabled
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                Saved Jobs
              </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              {/* Municipality Filter */}
              <select
                value={selectedMunicipality}
                className="px-3 py-1.5 border border-gray-300 rounded-full text-sm min-w-0 flex-shrink-0 bg-gray-50 text-gray-500 cursor-not-allowed"
                style={{ width: 'auto', minWidth: '120px' }}
                disabled
              >
                <option value="">All Municipalities</option>
                {municipalities.map(municipality => (
                  <option key={municipality} value={municipality}>{municipality}</option>
                ))}
              </select>

              {/* Region Filter */}
              <select
                value={selectedRegion}
                className="px-3 py-1.5 border border-gray-300 rounded-full text-sm min-w-0 flex-shrink-0 bg-gray-50 text-gray-500 cursor-not-allowed"
                style={{ width: 'auto', minWidth: '120px' }}
                disabled
              >
                <option value="">All Regions</option>
                {regions.map(region => (
                  <option key={region} value={region}>{region}</option>
                ))}
              </select>

              {/* Occupation Field Filter */}
              <select
                value={selectedOccupation}
                className="px-3 py-1.5 border border-gray-300 rounded-full text-sm min-w-0 flex-shrink-0 bg-gray-50 text-gray-500 cursor-not-allowed"
                style={{ width: 'auto', minWidth: '120px' }}
                disabled
              >
                <option value="">All Fields</option>
                {occupationFields.map(field => (
                  <option key={field} value={field}>{field}</option>
                ))}
              </select>

              {/* Remote Work Filter */}
              <label className="flex items-center gap-2 px-3 py-1.5 border border-gray-300 rounded-full text-sm cursor-not-allowed bg-gray-50">
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  className="rounded cursor-not-allowed"
                  disabled
                />
                <span className="text-gray-500">Remote Only</span>
              </label>
            </div>
          </form>
        </div>

        {/* Coming Soon Message */}
        <div className="bg-white/30 backdrop-blur-md rounded-2xl p-8 text-center">
          <div className="max-w-md mx-auto">
            <div className="mb-4">
              <svg 
                className="w-16 h-16 mx-auto text-gray-600 opacity-60" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={1.5} 
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" 
                />
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              Career Section Coming Soon
            </h2>
            <p className="text-gray-600 leading-relaxed">
              We're working hard to bring you the best job search experience. 
              The career section will be available soon with exciting opportunities 
              tailored just for you.
            </p>
            <div className="mt-4 text-sm text-gray-500">
              Stay tuned for updates!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Career;
