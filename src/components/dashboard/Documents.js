import React, { useState, useRef, useEffect } from 'react';
import api from '../../utils/api';
import { uploadDocumentToSupabase, listUserDocumentsFromSupabase, deleteDocumentFromSupabase } from '../../utils/supabaseDocuments';
import DocumentViewer from '../../utils/documentViewer';
// Lazy load heavy libs when needed
let pdfjsLib = null;
let Tesseract = null;

const Documents = () => {
  const [workDocuments, setWorkDocuments] = useState([]);
  const [schoolGrades, setSchoolGrades] = useState([]);
  const [dragOver, setDragOver] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [error, setError] = useState(null);
  const workFileRef = useRef(null);
  const schoolFileRef = useRef(null);
  const [gradeInput, setGradeInput] = useState('');
  const [includeModernLanguage, setIncludeModernLanguage] = useState(false); // 17 if true, else 16
  const [calculatedMerit, setCalculatedMerit] = useState(null);
  const [autoGrades, setAutoGrades] = useState([]); // extracted grades tokens A-F

  // Load existing documents from database on component mount
  useEffect(() => {
    // Get user ID from localStorage - user object contains _id field
    try {
      const userString = localStorage.getItem('user');
      if (userString) {
        const user = JSON.parse(userString);
        const currentUserId = user._id;
        
        if (currentUserId) {
          setUserId(currentUserId);
          loadDocuments(currentUserId);
        } else {
          setError('Unable to find user ID. Please log in again.');
          setLoading(false);
        }
      } else {
        setError('Unable to load documents. Please log in again.');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error parsing user from localStorage:', error);
      setError('Unable to load documents. Please log in again.');
      setLoading(false);
    }
  }, []);

  const loadDocuments = async (userIdParam = null) => {
    const currentUserId = userIdParam || userId;
    if (!currentUserId) {
      console.error('No userId available to load documents');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('Loading documents for user from Supabase:', currentUserId);

      // Fetch documents from Supabase storage
      const response = await listUserDocumentsFromSupabase(currentUserId);

      if (response.success) {
        const { documents } = response;
        
        // Separate documents by category
        const workDocs = documents.filter(doc => doc.category === 'work');
        const schoolDocs = documents.filter(doc => doc.category === 'school');
        
        setWorkDocuments(workDocs);
        setSchoolGrades(schoolDocs);
        
        console.log('Loaded documents from database:', {
          work: workDocs.length,
          school: schoolDocs.length,
          total: documents.length
        });
      } else {
        console.error('Failed to load documents:', response.error);
        setError(`Failed to load documents: ${response.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error loading documents from database:', error);
      if (error.message.includes('fetch')) {
        setError('Unable to connect to the server. Please check your internet connection.');
      } else {
        setError('An unexpected error occurred while loading documents.');
      }
    } finally {
      setLoading(false);
    }
  };

  const uploadFile = async (file, type) => {
    console.log('Uploading file:', file.name, 'Type:', type);

    if (!userId) {
      throw new Error('No userId available for upload');
    }

    try {
      console.log('Uploading to Supabase storage');

      const response = await uploadDocumentToSupabase(file, userId, type);
      console.log('Upload response:', response);
      
      if (response.success) {
        const uploadedFile = {
          id: response.documentId,
          name: response.metadata.fileName,
          size: response.metadata.fileSize,
          type: response.metadata.fileType,
          uploadDate: new Date(response.metadata.createdAt),
          category: type,
          url: response.url,
          metadata: response.metadata
        };
        console.log('File uploaded successfully:', uploadedFile);
        return uploadedFile;
      } else {
        throw new Error(response.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  };

  const handleFileUpload = async (files, type) => {
    console.log('handleFileUpload called with:', files, type);
    
    const newFiles = Array.from(files).slice(0, 4); // Max 4 files
    const currentFiles = type === 'work' ? workDocuments : schoolGrades;
    
    // Define allowed document file types
    const allowedDocumentTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'application/rtf',
      // Images (supported by UI text)
      'image/jpeg',
      'image/png'
    ];

    // Validate file types - reject images and non-document files
    const invalidFiles = newFiles.filter(file => !allowedDocumentTypes.includes(file.type));
    
    if (invalidFiles.length > 0) {
      const invalidFileNames = invalidFiles.map(file => file.name).join(', ');
      alert(`Invalid file type(s): ${invalidFileNames}. Only document files are allowed (PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, RTF).`);
      return;
    }
    
    console.log('New files:', newFiles);
    console.log('Current files count:', currentFiles.length);
    
    if (currentFiles.length + newFiles.length > 4) {
      alert(`Maximum 4 documents allowed for ${type === 'work' ? 'Work Documents' : 'School Grades'}`);
      return;
    }

    console.log('Starting upload process...');
    setIsUploading(true);
    
    try {
      // Upload files one by one
      for (let i = 0; i < newFiles.length; i++) {
        const file = newFiles[i];
        const fileId = `${type}-${Date.now()}-${i}`;
        
        console.log(`Uploading file ${i + 1}/${newFiles.length}:`, file.name);
        
        // Set initial progress
        setUploadProgress(prev => ({
          ...prev,
          [fileId]: 0
        }));

        try {
          const uploadedFile = await uploadFile(file, type);
          
          console.log('File uploaded successfully to database:', uploadedFile);
          
          // Mark as completed
          setUploadProgress(prev => ({
            ...prev,
            [fileId]: 100
          }));

          // If this is a school grade, try auto-analyzing the text and computing merit
          if (type === 'school') {
            await analyzeUploadedSchoolDoc(uploadedFile);
          }
          
        } catch (error) {
          console.error(`Failed to upload ${file.name}:`, error);
          alert(`Failed to upload ${file.name}. Please try again.`);
        }
      }

      // Reload documents from database after all uploads are complete
      console.log('All uploads completed, reloading documents from Supabase...');
      await loadDocuments();
      
    } finally {
      console.log('Upload process completed');
      setIsUploading(false);
      // Clear progress after a delay
      setTimeout(() => {
        setUploadProgress({});
      }, 2000);
    }
  };

  const handleDragOver = (e, type) => {
    e.preventDefault();
    setDragOver(type);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(null);
  };

  const handleDrop = (e, type) => {
    e.preventDefault();
    setDragOver(null);
    const files = e.dataTransfer.files;
    handleFileUpload(files, type);
  };

  const removeFile = async (id, type) => {
    if (!userId) {
      alert('No user ID available to delete document');
      return;
    }

    try {
      console.log(`Removing document ${id} for user ${userId} from Supabase`);

      // Delete from Supabase storage
      const response = await deleteDocumentFromSupabase(id);
      
      if (response.success) {
        console.log('Document deleted successfully from Supabase');
        
        // Reload documents to update the UI
        await loadDocuments();
      } else {
        throw new Error(response.error || 'Failed to delete document');
      }
    } catch (error) {
      console.error('Error removing file:', error);
      alert('Failed to remove file. Please try again.');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (fileType) => {
    if (fileType.includes('pdf')) {
      return (
        <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
        </svg>
      );
    } else if (fileType.includes('image')) {
      return (
        <svg className="w-8 h-8 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
        </svg>
      );
    } else if (fileType.includes('excel') || fileType.includes('spreadsheet')) {
      return (
        <svg className="w-8 h-8 text-green-500" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
        </svg>
      );
    } else {
      return (
        <svg className="w-8 h-8 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
        </svg>
      );
    }
  };

  const viewPDF = (file) => {
    // Create custom URL path for PDF viewing
    const pdfUrl = encodeURIComponent(file.url);
    const viewerUrl = `/pdf-viewer?url=${pdfUrl}&name=${encodeURIComponent(file.name)}`;
    window.open(viewerUrl, '_blank');
  };

  const viewImage = (file) => {
    // Open image in new tab
    window.open(file.url, '_blank');
  };

  const downloadFile = async (file) => {
    try {
      await DocumentViewer.viewDocument(file);
    } catch (error) {
      console.error('Document viewing error:', error);
      alert('Failed to open/download file. Please try again.');
    }
  };

  // ---- Merit calculator (Ednia scheme) ----
  const letterToPoints = (letter) => {
    switch ((letter || '').trim().toUpperCase()) {
      case 'A': return 20;
      case 'B': return 17.5;
      case 'C': return 15;
      case 'D': return 12.5;
      case 'E': return 10;
      case 'F': return 0;
      default: return null;
    }
  };

  const calculateMerit = () => {
    const tokens = gradeInput
      .split(/[,\s]+/)
      .map(t => t.trim())
      .filter(Boolean);
    const scores = tokens
      .map(letterToPoints)
      .filter((v) => v !== null);
    if (scores.length === 0) {
      setCalculatedMerit(0);
      return;
    }
    const topCount = includeModernLanguage ? 17 : 16;
    const sum = scores
      .sort((a, b) => b - a)
      .slice(0, topCount)
      .reduce((acc, v) => acc + v, 0);
    setCalculatedMerit(sum);
  };

  // Automatically analyze a just-uploaded school grades document (text-like)
  const canAnalyzeTextually = (uploadedFile) => {
    const name = (uploadedFile?.name || '').toLowerCase();
    const type = (uploadedFile?.type || '').toLowerCase();
    if (type.startsWith('text/')) return true;
    if (type.includes('rtf') || name.endsWith('.rtf')) return true;
    if (name.endsWith('.txt') || name.endsWith('.csv') || name.endsWith('.md') || name.endsWith('.json')) return true;
    return false;
  };

  const extractGradesFromText = (text) => {
    // Match standalone letters A-F (ignore case). Avoid catching parts of words by word boundaries.
    const matches = text.match(/\b[A-F]\b/gi) || [];
    return matches.map(m => m.toUpperCase());
  };

  const computeMeritFromTokens = (tokens) => {
    const scores = tokens.map(letterToPoints).filter(v => v !== null);
    if (scores.length === 0) return 0;
    const topCount = includeModernLanguage ? 17 : 16;
    return scores.sort((a,b)=>b-a).slice(0, topCount).reduce((a,b)=>a+b,0);
  };

  const analyzeUploadedSchoolDoc = async (uploadedFile) => {
    try {
      if (!uploadedFile?.url) return;
      let tokens = [];
      if (canAnalyzeTextually(uploadedFile)) {
        const res = await fetch(uploadedFile.url);
        const text = await res.text();
        tokens = extractGradesFromText(text);
      } else {
        const name = (uploadedFile?.name || '').toLowerCase();
        const type = (uploadedFile?.type || '').toLowerCase();
        if (type.includes('pdf') || name.endsWith('.pdf')) {
          if (!pdfjsLib) {
            pdfjsLib = await import('pdfjs-dist/build/pdf');
            const workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.js';
            pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
          }
          const pdf = await pdfjsLib.getDocument(uploadedFile.url).promise;
          let fullText = '';
          for (let p = 1; p <= pdf.numPages; p++) {
            const page = await pdf.getPage(p);
            const content = await page.getTextContent();
            fullText += content.items.map(it => it.str).join(' ') + '\n';
          }
          tokens = extractGradesFromText(fullText);
        } else if (type.startsWith('image/') || name.match(/\.(png|jpg|jpeg|webp)$/)) {
          if (!Tesseract) {
            Tesseract = (await import('tesseract.js')).default;
          }
          const { data: { text } } = await Tesseract.recognize(uploadedFile.url, 'eng');
          tokens = extractGradesFromText(text);
        } else {
          // Unsupported binary formats (e.g., docx). Skip.
          tokens = [];
        }
      }
      setAutoGrades(tokens);
      setGradeInput(tokens.join(' '));
      setCalculatedMerit(computeMeritFromTokens(tokens));
    } catch (e) {
      // Ignore extraction failures for now
    }
  };

  return (
    <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 p-4 overflow-y-auto">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Document Upload</h1>
          <p className="text-gray-600">Upload your work documents and school grades to get personalized guidance</p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading your documents...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
            <p className="text-red-700">{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* No User ID Warning */}
        {!userId && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
            <p className="text-red-700">Unable to load documents. Please log in again.</p>
          </div>
        )}

        {/* Upload Sections - Show only when not loading and user ID is available */}
        {!loading && userId && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Work Documents Section */}
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 border border-gray-200/30 shadow-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Work Documents</h2>
              <span className="text-sm text-gray-500">{workDocuments.length}/4 documents</span>
            </div>
            
            {/* Upload Area */}
            <div
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 ${
                dragOver === 'work' 
                  ? 'border-gray-400 bg-gray-50/50' 
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragOver={(e) => handleDragOver(e, 'work')}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, 'work')}
            >
              <div className="space-y-3">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-600 font-medium text-sm">Drop files here or click to upload</p>
                  <p className="text-xs text-gray-500">PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, RTF, JPG, PNG</p>
                </div>
                <button
                  onClick={() => workFileRef.current?.click()}
                  disabled={workDocuments.length >= 4 || isUploading}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-gray-900 to-gray-700 text-white text-xs font-semibold rounded-full shadow-sm hover:from-gray-800 hover:to-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  style={{ color: '#fff' }}
                >
                  {isUploading && (
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <circle cx="12" cy="12" r="10" strokeWidth="4" className="opacity-25" />
                      <path d="M4 12a8 8 0 018-8" strokeWidth="4" className="opacity-75" />
                    </svg>
                  )}
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  {isUploading ? 'Uploading…' : 'Choose Files'}
                </button>
              </div>
            </div>

            {/* File List */}
            {workDocuments.length > 0 && (
              <div className="mt-4 space-y-2">
                {workDocuments.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-2 bg-white/30 rounded-lg">
                    <div className="flex items-center space-x-2 flex-1 min-w-0">
                      {getFileIcon(file.type)}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-900 truncate">{file.name}</p>
                        <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      {file.url && file.type?.includes('pdf') && (
                        <>
                          <button
                            onClick={() => viewPDF(file)}
                            className="text-green-500 hover:text-green-700 transition-colors flex-shrink-0"
                            title="View PDF"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => downloadFile(file)}
                            className="text-blue-500 hover:text-blue-700 transition-colors flex-shrink-0"
                            title="Download PDF"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </button>
                        </>
                      )}
                      {file.url && !file.type?.includes('pdf') && (
                        <button
                          onClick={() => downloadFile(file)}
                          className="text-blue-500 hover:text-blue-700 transition-colors flex-shrink-0"
                          title={file.type?.includes('image') ? 'View image' : 'Download file'}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {file.type?.includes('image') ? (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            )}
                          </svg>
                        </button>
                      )}
                      <button
                        onClick={() => removeFile(file.id, 'work')}
                        className="text-red-500 hover:text-red-700 transition-colors flex-shrink-0"
                        title="Remove file"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <input
              ref={workFileRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.jpg,.jpeg,.png"
              onChange={(e) => handleFileUpload(e.target.files, 'work')}
              className="hidden"
            />
          </div>

          {/* School Grades Section */}
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 border border-gray-200/30 shadow-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">School Grades</h2>
              <span className="text-sm text-gray-500">{schoolGrades.length}/4 documents</span>
            </div>
            
            {/* Upload Area */}
            <div
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-all duration-200 ${
                dragOver === 'school' 
                  ? 'border-gray-400 bg-gray-50/50' 
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragOver={(e) => handleDragOver(e, 'school')}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, 'school')}
            >
              <div className="space-y-3">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-600 font-medium text-sm">Drop files here or click to upload</p>
                  <p className="text-xs text-gray-500">PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, RTF, JPG, PNG</p>
                </div>
                <button
                  onClick={() => schoolFileRef.current?.click()}
                  disabled={schoolGrades.length >= 4 || isUploading}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-gray-900 to-gray-700 text-white text-xs font-semibold rounded-full shadow-sm hover:from-gray-800 hover:to-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  style={{ color: '#fff' }}
                >
                  {isUploading && (
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <circle cx="12" cy="12" r="10" strokeWidth="4" className="opacity-25" />
                      <path d="M4 12a8 8 0 018-8" strokeWidth="4" className="opacity-75" />
                    </svg>
                  )}
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  {isUploading ? 'Uploading…' : 'Choose Files'}
                </button>
              </div>
            </div>

            {/* File List */}
            {schoolGrades.length > 0 && (
              <div className="mt-4 space-y-2">
                {schoolGrades.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-2 bg-white/30 rounded-lg">
                    <div className="flex items-center space-x-2 flex-1 min-w-0">
                      {getFileIcon(file.type)}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-gray-900 truncate">{file.name}</p>
                        <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      {file.url && file.type?.includes('pdf') && (
                        <>
                          <button
                            onClick={() => viewPDF(file)}
                            className="text-green-500 hover:text-green-700 transition-colors flex-shrink-0"
                            title="View PDF"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => downloadFile(file)}
                            className="text-blue-500 hover:text-blue-700 transition-colors flex-shrink-0"
                            title="Download PDF"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </button>
                        </>
                      )}
                      {file.url && !file.type?.includes('pdf') && (
                        <button
                          onClick={() => downloadFile(file)}
                          className="text-blue-500 hover:text-blue-700 transition-colors flex-shrink-0"
                          title={file.type?.includes('image') ? 'View image' : 'Download file'}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            {file.type?.includes('image') ? (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            ) : (
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            )}
                          </svg>
                        </button>
                      )}
                      <button
                        onClick={() => removeFile(file.id, 'school')}
                        className="text-red-500 hover:text-red-700 transition-colors flex-shrink-0"
                        title="Remove file"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Merit calculator appears when school grades exist */}
            {schoolGrades.length > 0 && (
              <div className="mt-6 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200/50 rounded-2xl shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h4 className="text-lg font-bold text-gray-900">Merit Grade Calculator</h4>
                  </div>
                  {calculatedMerit !== null && (
                    <div className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white text-sm font-bold rounded-full shadow-lg">
                      Merit: {calculatedMerit}
                    </div>
                  )}
                </div>
                
                <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 mb-4 border border-white/50">
                  <p className="text-sm text-gray-700 leading-relaxed">
                    We automatically detect grades (A–F) from your upload and calculate your merit score. 
                    <span className="font-semibold text-gray-900"> A=20, B=17.5, C=15, D=12.5, E=10, F=0</span>
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center space-x-3 cursor-pointer group">
                    <div className="relative">
                      <input 
                        type="checkbox" 
                        className="sr-only" 
                        checked={includeModernLanguage} 
                        onChange={(e) => {
                          setIncludeModernLanguage(e.target.checked);
                          if (gradeInput) calculateMerit();
                          if (autoGrades.length > 0) setCalculatedMerit(computeMeritFromTokens(autoGrades));
                        }} 
                      />
                      <div className={`w-5 h-5 rounded border-2 transition-all duration-200 ${
                        includeModernLanguage 
                          ? 'bg-blue-600 border-blue-600' 
                          : 'bg-white border-gray-300 group-hover:border-blue-400'
                      }`}>
                        {includeModernLanguage && (
                          <svg className="w-3 h-3 text-white m-0.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-medium text-gray-800 group-hover:text-blue-700 transition-colors">
                      Include modern language (17 subjects)
                    </span>
                  </label>
                  
                  {calculatedMerit === null && (
                    <div className="text-sm text-gray-500 italic">
                      Upload a grade file to calculate merit
                    </div>
                  )}
                </div>

                {autoGrades.length > 0 && (
                  <div className="mt-4 p-3 bg-white/40 rounded-lg border border-white/50">
                    <div className="flex items-center space-x-2 mb-2">
                      <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-sm font-medium text-gray-800">Detected grades:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {autoGrades.map((grade, index) => (
                        <span 
                          key={index}
                          className="px-2 py-1 bg-white/60 text-xs font-semibold text-gray-800 rounded-md border border-white/50"
                        >
                          {grade}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <input
              ref={schoolFileRef}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.rtf,.jpg,.jpeg,.png"
              onChange={(e) => handleFileUpload(e.target.files, 'school')}
              className="hidden"
            />
          </div>
          </div>
        )}

        {/* Summary Section */}
        {!loading && userId && (
          <>
            <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 border border-gray-200/30 shadow-md">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Summary</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Work Documents Summary */}
                <div className="bg-white/30 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900">Work Documents</h4>
                    <span className="text-sm text-gray-500">{workDocuments.length}/4</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300" 
                      style={{ width: `${(workDocuments.length / 4) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-600">
                    {workDocuments.length === 0 
                      ? 'No documents uploaded' 
                      : `${workDocuments.length} document${workDocuments.length === 1 ? '' : 's'} uploaded`
                    }
                  </p>
                </div>

                {/* School Grades Summary */}
                <div className="bg-white/30 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900">School Grades</h4>
                    <span className="text-sm text-gray-500">{schoolGrades.length}/4</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div 
                      className="bg-green-500 h-2 rounded-full transition-all duration-300" 
                      style={{ width: `${(schoolGrades.length / 4) * 100}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-gray-600">
                    {schoolGrades.length === 0 
                      ? 'No documents uploaded' 
                      : `${schoolGrades.length} document${schoolGrades.length === 1 ? '' : 's'} uploaded`
                    }
                  </p>
                </div>
              </div>

              {/* Overall Progress */}
              <div className="mt-4 pt-4 border-t border-gray-200/50">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">Overall Progress</h4>
                  <span className="text-sm text-gray-500">
                    {workDocuments.length + schoolGrades.length}/8 total documents
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all duration-300" 
                    style={{ width: `${((workDocuments.length + schoolGrades.length) / 8) * 100}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  {workDocuments.length + schoolGrades.length === 0 
                    ? 'Start uploading your documents to get personalized guidance'
                    : workDocuments.length + schoolGrades.length === 8
                    ? 'All documents uploaded! You\'re ready for personalized guidance'
                    : `${8 - (workDocuments.length + schoolGrades.length)} more document${8 - (workDocuments.length + schoolGrades.length) === 1 ? '' : 's'} needed`
                  }
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <div className="text-center">
              <button
                disabled={workDocuments.length === 0 && schoolGrades.length === 0 || isUploading}
                className="inline-flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-gray-900 to-gray-700 text-white font-semibold rounded-full shadow-sm hover:from-gray-800 hover:to-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isUploading && (
                  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10" strokeWidth="4" className="opacity-25" />
                    <path d="M4 12a8 8 0 018-8" strokeWidth="4" className="opacity-75" />
                  </svg>
                )}
                {isUploading ? 'Uploading Documents…' : 'Documents Saved'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Documents;
