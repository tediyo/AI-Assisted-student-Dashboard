// Import Groq client for direct AI integration
import { groqApi } from './groqClient';

// Tunnel backend base URL
const TUNNEL_BASE_URL = process.env.REACT_APP_userServer_PRODUCTION || 'https://endpoints-tunnel.vercel.app';

// Helper function for making robust API calls with retry logic
const makeApiCall = async (url, options = {}, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`🌐 API Call (attempt ${attempt}/${maxRetries}): ${url}`);
      
      // Prepare headers based on request method and body type
      const headers = {
        'Accept': 'application/json',
        ...options.headers,
      };
      
      // Only add Content-Type for requests with JSON body (POST, PUT, PATCH)
      // Don't add Content-Type for FormData (browser sets it automatically with boundary)
      if (options.method && 
          ['POST', 'PUT', 'PATCH'].includes(options.method.toUpperCase()) &&
          !(options.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
      }
      
      const response = await fetch(url, {
        ...options,
        headers,
        mode: 'cors',
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log(`✅ API Success: ${url}`, data);
        return data;
      } else {
        console.error(`❌ API Error ${response.status}: ${url}`, response.statusText);
        
        // Retry on server errors (5xx) or rate limiting (429)
        if ((response.status >= 500 || response.status === 429) && attempt < maxRetries) {
          console.log(`🔄 Retrying API call (attempt ${attempt + 1}/${maxRetries}) after 1 second...`);
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }
        
        // Try to get error message from response
        try {
          const errorData = await response.json();
          throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
        } catch {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
      }
    } catch (error) {
      console.error(`🚨 Network error (attempt ${attempt}/${maxRetries}):`, error);
      
      // Retry on network errors
      if (attempt < maxRetries) {
        console.log(`🔄 Retrying due to network error (attempt ${attempt + 1}/${maxRetries}) after 1 second...`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }
      
      throw error;
    }
  }
};

// API utility functions
export const api = {
  // User authentication endpoints
  login: async (email, password) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/users/login`, {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },

  signup: async (firstName, lastName, email, password) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/users/signup`, {
      method: 'POST',
      body: JSON.stringify({ firstName, lastName, email, password })
    });
  },

  changePassword: async (currentPassword, newPassword, confirmPassword) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/users/change-password`, {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
    });
  },

  // Account activation endpoints
  checkActivation: async (userId) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/activation/check`, {
      method: 'POST',
      body: JSON.stringify({ userId })
    });
  },

  updateActivation: async (userId, accountActivated, aboutUser = []) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/activation/update`, {
      method: 'POST',
      body: JSON.stringify({ userId, accountActivated, aboutUser })
    });
  },

  // Password reset endpoints
  requestPasswordChange: async (email) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/password/request-change`, {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  changePasswordWithToken: async (newPassword, changePasswordUuid) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/password/change`, {
      method: 'POST',
      body: JSON.stringify({ newPassword, changePasswordUuid })
    });
  },

  // Document management endpoints
  uploadDocument: async (file, userId, category) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', userId);
    formData.append('category', category);

    return await makeApiCall(`${TUNNEL_BASE_URL}/api/upload`, {
      method: 'POST',
      body: formData
    });
  },

  getUserDocuments: async (userId, category = null) => {
    let url = `${TUNNEL_BASE_URL}/api/documents/${userId}`;
    if (category) {
      url += `?category=${category}`;
    }
    return await makeApiCall(url);
  },

  deleteDocument: async (userId, documentId) => {
    // Extract just the document ID from the full path
    // e.g., "uploads/68dbf1b37fedb521b7e44d81/work/yms22tqhfsixprcygec2" -> "yms22tqhfsixprcygec2"
    const actualDocumentId = documentId.includes('/work/') ? documentId.split('/work/')[1] : documentId;
    
    console.log('Deleting document with ID:', actualDocumentId);
    
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/documents/delete`, {
      method: 'POST',
      body: JSON.stringify({
        documentId: actualDocumentId
      })
    });
  },

  // Email subscription endpoint
  subscribeEmail: async (email) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/subscribers`, {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  // Education endpoints
  getEducationPrograms: async (params) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${TUNNEL_BASE_URL}/api/education?${queryString}`;
    return await makeApiCall(url);
  },

  getProgramDetails: async (programId) => {
    const url = `${TUNNEL_BASE_URL}/api/education/program/${programId}`;
    return await makeApiCall(url);
  },

  saveEducationProgram: async (userId, educationId, education) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/education/saved/save`, {
      method: 'POST',
      body: JSON.stringify({ userId, educationId, education })
    });
  },

  deleteSavedEducationProgram: async (userId, educationId) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/education/saved/delete`, {
      method: 'POST',
      body: JSON.stringify({ userId, educationId })
    });
  },

  getSavedEducationPrograms: async (userId) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/education/saved`, {
      method: 'POST',
      body: JSON.stringify({ userId })
    });
  },

  // Career endpoints
  getCareerJobs: async (params) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${TUNNEL_BASE_URL}/api/careers?${queryString}`;
    return await makeApiCall(url);
  },


  // Mailing service endpoints
  sendNewUserEmail: async (email) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/mail/new-user`, {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  sendNewSubscriberEmail: async (email) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/mail/new-subscriber`, {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  // Message endpoints
  sendStudentMessage: async (messageData) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/messages/send-student-message`, {
      method: 'POST',
      body: JSON.stringify(messageData)
    });
  },

  // Application endpoints
  applyToProgram: async (userId, programData, programId, programTitle, providerName) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/applications/apply`, {
      method: 'POST',
      body: JSON.stringify({ userId, programData, programId, programTitle, providerName })
    });
  },

  getUserApplications: async (userId, page = 1, limit = 10, status = '') => {
    const queryParams = new URLSearchParams({ page, limit });
    if (status) queryParams.append('status', status);
    
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/applications/user/${userId}?${queryParams}`);
  },

  getApplicationById: async (applicationId) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/applications/${applicationId}`);
  },

  updateApplicationStatus: async (applicationId, status) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/applications/${applicationId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  deleteApplication: async (applicationId) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/applications/${applicationId}`, {
      method: 'DELETE'
    });
  }
};

// Helper function to get user data from localStorage
export const getUserData = () => {
  try {
    const userData = localStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error parsing user data:', error);
    return null;
  }
};

// Helper function to get user ID
export const getUserId = () => {
  const userData = getUserData();
  return userData ? userData._id : null;
};

// Error handling utility
export const handleApiError = (error, defaultMessage = 'An error occurred') => {
  console.error('API Error:', error);
  
  if (error.message) {
    return error.message;
  }
  
  if (typeof error === 'string') {
    return error;
  }
  
  return defaultMessage;
};

// Response validation utility
export const validateResponse = (response, expectedSuccess = true) => {
  if (!response) {
    throw new Error('No response received');
  }
  
  if (expectedSuccess && !response.success) {
    throw new Error(response.message || 'Request failed');
  }
  
  return response;
};

// AI Assistant endpoints - Enhanced with Groq integration
export const aiApi = {
  // Send a chat message to AI Assistant (now using Groq)
  sendChatMessage: async (message, userId, conversationId = null, context = null) => {
    try {
      // First try Groq for fast, local processing
      const groqResponse = await groqApi.sendChatMessage(
        message, 
        context?.previousMessages || [], 
        context?.systemPrompt || null,
        userId
      );
      
      if (groqResponse.success) {
        return groqResponse;
      }
      
      // Fallback to original API if Groq fails
      console.warn('Groq failed, falling back to original API');
      return await makeApiCall(`${TUNNEL_BASE_URL}/api/chat/message`, {
        method: 'POST',
        body: JSON.stringify({
          message,
          userId,
          conversationId,
          context
        })
      });
    } catch (error) {
      console.error('AI API Error:', error);
      // Final fallback to original API
      return await makeApiCall(`${TUNNEL_BASE_URL}/api/chat/message`, {
        method: 'POST',
        body: JSON.stringify({
          message,
          userId,
          conversationId,
          context
        })
      });
    }
  },

  // Send a full conversation to AI Assistant
  sendConversation: async (messages, userId, systemPrompt = null) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/chat/conversation`, {
      method: 'POST',
      body: JSON.stringify({
        messages,
        userId,
        systemPrompt
      })
    });
  },

  // Send a task to AI Assistant
  sendAssistantTask: async (task, taskData, userId, options = {}) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/assistant/task`, {
      method: 'POST',
      body: JSON.stringify({
        task,
        data: taskData,
        userId,
        options
      })
    });
  },

  // Analyze a document (now using Groq)
  analyzeDocument: async (content, analysisType, userId) => {
    try {
      // First try Groq for fast document analysis
      const groqResponse = await groqApi.analyzeDocument(content, analysisType, userId);
      
      if (groqResponse.success) {
        return groqResponse;
      }
      
      // Fallback to original API
      console.warn('Groq document analysis failed, falling back to original API');
      return await makeApiCall(`${TUNNEL_BASE_URL}/api/assistant/analyze-document`, {
        method: 'POST',
        body: JSON.stringify({
          content,
          analysisType,
          userId
        })
      });
    } catch (error) {
      console.error('Document Analysis Error:', error);
      return await makeApiCall(`${TUNNEL_BASE_URL}/api/assistant/analyze-document`, {
        method: 'POST',
        body: JSON.stringify({
          content,
          analysisType,
          userId
        })
      });
    }
  },

  // Get AI Assistant capabilities
  getCapabilities: async () => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/assistant/capabilities`);
  },

  // Get available AI models
  getModels: async () => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/chat/models`);
  },

  // Health check for AI service
  checkHealth: async () => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/ai-health`);
  },

  // Get conversation history for a user
  getConversationHistory: async (userId) => {
    return await makeApiCall(`${TUNNEL_BASE_URL}/api/chat/history?userId=${userId}`);
  },

  // Groq-specific endpoints
  groq: {
    // Health check for Groq service
    checkHealth: async () => {
      try {
        return await groqApi.checkHealth();
      } catch (error) {
        return {
          success: false,
          error: error.message
        };
      }
    },

    // Generate career guidance using Groq
    generateCareerGuidance: async (userProfile, goals, context = {}) => {
      try {
        return await groqApi.generateCareerGuidance(userProfile, goals, context);
      } catch (error) {
        return {
          success: false,
          error: error.message
        };
      }
    },

    // Get Groq model information
    getModelInfo: () => {
      return {
        success: true,
        data: {
          model: 'llama-3.1-8b-instant',
          provider: 'Groq',
          speed: '840 TPS',
          contextWindow: '128k tokens',
          inputPrice: '$0.05 per 1M tokens',
          outputPrice: '$0.08 per 1M tokens'
        }
      };
    }
  }
};

export default api;
