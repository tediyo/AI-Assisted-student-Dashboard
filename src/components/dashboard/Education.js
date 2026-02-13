import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';

const Education = () => {
  const { page = '1' } = useParams();
  const navigate = useNavigate();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [qualifiedFilter, setQualifiedFilter] = useState('all');
  const [savedPrograms, setSavedPrograms] = useState([]);
  const [user, setUser] = useState(null);

  // Swedish counties
  const counties = [
    'Stockholms län', 'Västra Götalands län', 'Skåne län', 'Östergötlands län',
    'Jönköpings län', 'Kronobergs län', 'Kalmar län', 'Gotlands län',
    'Blekinge län', 'Hallands län', 'Värmlands län',
    'Örebro län', 'Västmanlands län', 'Dalarnas län', 'Gävleborgs län',
    'Västernorrlands län', 'Jämtlands län', 'Västerbottens län', 'Norrbottens län'
  ];

  // Education types
  const educationTypes = [
    { value: 'yh', label: 'Yrkeshögskoleutbildning' },
    { value: 'university', label: 'Universitet' },
    { value: 'college', label: 'Högskola' }
  ];

  // Helper function to get initials from provider name
  const getProviderInitials = (providerName) => {
    if (!providerName) return 'UN';
    const words = providerName.trim().split(' ');
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  };

  // Helper function to generate light, subtle gradient colors for white mood
  const getProviderGradient = (providerName) => {
    if (!providerName) return 'from-gray-50 to-gray-100';
    
    const lightGradients = [
      'from-orange-50 to-orange-100',        // Very light orange
      'from-blue-50 to-blue-100',           // Very light blue  
      'from-pink-50 to-pink-100',           // Very light pink
      'from-purple-50 to-purple-100',       // Very light purple
      'from-indigo-50 to-indigo-100',       // Very light indigo
      'from-cyan-50 to-cyan-100',           // Very light cyan
      'from-teal-50 to-teal-100',           // Very light teal
      'from-emerald-50 to-emerald-100',     // Very light emerald
      'from-yellow-50 to-yellow-100',       // Very light yellow
      'from-rose-50 to-rose-100'            // Very light rose
    ];
    
    // Use provider name to determine which gradient to use consistently
    const hash = providerName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return lightGradients[hash % lightGradients.length];
  };

  // Helper function to get text color that matches the gradient
  const getProviderTextColor = (providerName) => {
    if (!providerName) return 'text-gray-600';
    
    const textColors = [
      'text-orange-600',   // Orange text for orange gradient
      'text-blue-600',     // Blue text for blue gradient
      'text-pink-600',     // Pink text for pink gradient
      'text-purple-600',   // Purple text for purple gradient
      'text-indigo-600',   // Indigo text for indigo gradient
      'text-cyan-600',     // Cyan text for cyan gradient
      'text-teal-600',     // Teal text for teal gradient
      'text-emerald-600',  // Emerald text for emerald gradient
      'text-yellow-600',   // Yellow text for yellow gradient
      'text-rose-600'      // Rose text for rose gradient
    ];
    
    const hash = providerName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return textColors[hash % textColors.length];
  };

  useEffect(() => {
    fetchPrograms();
    loadUserData();
  }, [page, selectedCounty, selectedType, qualifiedFilter]);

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

  const fetchSavedPrograms = async () => {
    if (!user?._id) {
      console.log('No user ID available for fetching saved programs');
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
    }
  };

  const fetchPrograms = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams({
        page: (parseInt(page) - 1).toString(),
        size: '20'
      });

      if (searchTerm) params.append('searchTerm', searchTerm);
      if (selectedCounty) params.append('county', selectedCounty);
      if (selectedType) params.append('typeOfSchool', selectedType);

      const data = await api.getEducationPrograms(params);

      if (data.success) {
        setPrograms(data.data.programs || []);
        setPagination(data.data.pagination || {});
      } else {
        setError(data.message || 'Failed to fetch programs');
      }
    } catch (err) {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    navigate('/dashboard/education/1');
    fetchPrograms();
  };

  const handlePageChange = (newPage) => {
    navigate(`/dashboard/education/${newPage}`);
  };

  const toggleSaveProgram = async (program) => {
    if (!user?._id) return;
    
    const isSaved = Array.isArray(savedPrograms) && savedPrograms.some(p => p.educationId === program.id);
    
    try {
      if (isSaved) {
        // Delete saved program
        const data = await api.deleteSavedEducationProgram(user._id, program.id);
        
        if (data.success) {
          setSavedPrograms(prev => prev.filter(p => p.educationId !== program.id));
        }
      } else {
        // Save program
        const data = await api.saveEducationProgram(user._id, program.id, program);
        
        if (data.success) {
          setSavedPrograms(prev => [...prev, { educationId: program.id, education: program }]);
        }
      }
    } catch (err) {
      console.error('Failed to toggle save program:', err);
    }
  };

  const isProgramSaved = (programId) => {
    if (!Array.isArray(savedPrograms)) {
      console.log('savedPrograms is not an array:', savedPrograms);
      return false;
    }
    return savedPrograms.some(p => p.educationId === programId);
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
        {/* Search and Filters */}
        <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4 mb-6">
          <form onSubmit={handleSearch} className="space-y-4">
            {/* Search Input and Saved Programs */}
            <div className="flex gap-3 items-center">
              <div className="relative flex-1 max-w-md">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search education programs..."
                  className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              
              <button
                onClick={() => navigate('/dashboard/education/saved')}
                className="px-4 py-2 bg-white text-gray-700 rounded-full hover:bg-gray-50 transition-colors text-sm flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                Saved Programs
              </button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2">
              {/* County Filter */}
              <select
                value={selectedCounty}
                onChange={(e) => setSelectedCounty(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm min-w-0 flex-shrink-0"
                style={{ width: 'auto', minWidth: '120px' }}
              >
                <option value="">All Counties</option>
                {counties.map(county => (
                  <option key={county} value={county}>{county}</option>
                ))}
              </select>

              {/* Education Type Filter */}
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm min-w-0 flex-shrink-0"
                style={{ width: 'auto', minWidth: '120px' }}
              >
                <option value="">All Types</option>
                {educationTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>

              {/* Qualified Filter */}
              <select
                value={qualifiedFilter}
                onChange={(e) => setQualifiedFilter(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm min-w-0 flex-shrink-0"
                style={{ width: 'auto', minWidth: '120px' }}
              >
                <option value="all">All Programs</option>
                <option value="qualified">Qualified</option>
              </select>
            </div>
          </form>
        </div>

        {/* Results */}
        {error ? (
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 text-center">
            <p className="text-red-600">{error}</p>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {renderSkeletonCards()}
          </div>
        ) : (
          <>
            {/* Programs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {programs.map((program) => (
                <div
                  key={program.id}
                  onClick={() => navigate(`/dashboard/education/program/${program.id}`)}
                  className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-200 relative cursor-pointer h-full flex flex-col hover:scale-[1.02]"
                >
                  {/* Save Icon - Top Right */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaveProgram(program);
                    }}
                    className={`absolute top-3 right-3 p-1 rounded-full transition-colors z-10 ${
                      isProgramSaved(program.id)
                        ? 'text-red-600 hover:text-red-700 bg-red-50'
                        : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                    }`}
                  >
                    <svg className="w-4 h-4" fill={isProgramSaved(program.id) ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                    </svg>
                  </button>

                  {/* Type of School Label */}
                  <div className="mb-2">
                    <span className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full font-medium">
                      {program.education?.typeOfSchool && program.education.typeOfSchool.length > 10 
                        ? `${program.education.typeOfSchool.substring(0, 10)}...`
                        : program.education?.typeOfSchool || 'Education Program'
                      }
                    </span>
                  </div>

                  <h3 className="font-semibold text-gray-900 mb-3 line-clamp-2 pr-8 flex-grow">
                    {program.title}
                  </h3>
                  
                  <div className="space-y-1 text-xs text-gray-500 mb-3">
                    <p><span className="font-medium">Location:</span> {program.location?.municipality}, {program.location?.county}</p>
                    <p><span className="font-medium">Credits:</span> {program.education?.credits}</p>
                    <p><span className="font-medium">Pace:</span> {program.education?.paceOfStudy}%</p>
                    {program.education?.distance && (
                      <p><span className="font-medium">Distance:</span> Yes</p>
                    )}
                    {program.schedule?.semesterStartFrom && (
                      <p><span className="font-medium">Start:</span> {new Date(program.schedule.semesterStartFrom).toLocaleDateString()}</p>
                    )}
                  </div>

                  {/* School name and avatar at bottom */}
                  <div className="flex items-center gap-3 mt-auto pt-2">
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${getProviderGradient(program.provider)} flex items-center justify-center shadow-sm border border-white/50`}>
                      <span className={`text-xs font-bold ${getProviderTextColor(program.provider)}`}>
                        {getProviderInitials(program.provider)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 font-medium">
                      {program.provider}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {renderPagination()}
          </>
        )}
      </div>
    </div>
  );
};

export default Education;
