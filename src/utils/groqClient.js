import { Groq } from 'groq-sdk';

let groqClient = null;

export function getGroqClient() {
  if (groqClient) return groqClient;

  const apiKey = process.env.REACT_APP_GROK_API || process.env.REACT_APP_GROQ_API_KEY;
  
  console.log('🔑 Checking for Groq API key...');
  console.log('REACT_APP_GROK_API:', process.env.REACT_APP_GROK_API ? '✅ Found' : '❌ Not found');
  console.log('REACT_APP_GROQ_API_KEY:', process.env.REACT_APP_GROQ_API_KEY ? '✅ Found' : '❌ Not found');
  
  if (!apiKey) {
    console.error('❌ Groq API key missing. Ensure REACT_APP_GROK_API is set in .env');
    throw new Error('Groq configuration missing');
  }
  
  console.log('✅ Groq API key found, initializing client...');

  groqClient = new Groq({
    apiKey: apiKey,
    dangerouslyAllowBrowser: true // Only for development - use backend in production
  });
  
  return groqClient;
}

// Groq API functions optimized for Emmaus's use cases
export const groqApi = {
  // Send chat message with context
  sendChatMessage: async (message, conversationHistory = [], systemPrompt = null, userId = null) => {
    try {
      const groq = getGroqClient();
      
      // Build messages array with system prompt
      const messages = [];
      
      if (systemPrompt) {
        messages.push({
          role: 'system',
          content: systemPrompt
        });
      }
      
      // Add conversation history
      messages.push(...conversationHistory);
      
      // Add current user message
      messages.push({
        role: 'user',
        content: message
      });

      const response = await groq.chat.completions.create({
        messages: messages,
        model: 'llama-3.1-8b-instant',
        temperature: 0.7,
        max_tokens: 2048,
        stream: false
      });

      return {
        success: true,
        data: {
          message: response.choices[0].message.content,
          usage: response.usage,
          model: 'llama-3.1-8b-instant'
        }
      };
    } catch (error) {
      console.error('Groq API Error:', error);
      return {
        success: false,
        error: error.message || 'Failed to get response from AI'
      };
    }
  },

  // Analyze documents with Groq
  analyzeDocument: async (documentContent, analysisType = 'general', userId = null) => {
    try {
      console.log('🤖 Groq document analysis starting...');
      console.log('📄 Document content length:', documentContent.length);
      console.log('📊 Analysis type:', analysisType);
      console.log('👤 User ID:', userId);
      
      const groq = getGroqClient();
      console.log('✅ Groq client initialized');
      
      const systemPrompt = `You are Emmaus's AI Career Advisor. Analyze the provided documents and give comprehensive insights about:

DOCUMENT TYPE ANALYSIS:
- Identify if this is a CV/resume, academic transcript, certificate, or other document
- Extract key information like job titles, skills, education, experience
- Note any specific technologies, programming languages, or tools mentioned
- Identify career level (entry, mid, senior) and industry focus

CAREER INSIGHTS:
- Current career path and specialization (e.g., Flutter developer, data scientist, etc.)
- Key skills and technologies demonstrated
- Career progression and experience level
- Areas for development and growth opportunities

RECOMMENDATIONS:
- Career advancement opportunities
- Skills to develop further
- Educational pathways to consider
- Industry-specific guidance

Be specific, actionable, and reference concrete examples from the documents. If this is a CV/resume, focus on the person's current role, skills, and career trajectory. Provide personalized recommendations based on their actual experience and achievements.`;

      console.log('📤 Sending request to Groq API...');
      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: `Please analyze this document (${analysisType}):\n\n${documentContent}`
          }
        ],
        model: 'llama-3.1-8b-instant',
        temperature: 0.5,
        max_tokens: 1500
      });

      console.log('✅ Groq API response received');
      console.log('📊 Response usage:', response.usage);
      console.log('📝 Analysis length:', response.choices[0].message.content.length);

      return {
        success: true,
        data: {
          analysis: response.choices[0].message.content,
          usage: response.usage
        }
      };
    } catch (error) {
      console.error('❌ Groq Document Analysis Error:', error);
      console.error('❌ Error details:', {
        message: error.message,
        status: error.status,
        code: error.code
      });
      return {
        success: false,
        error: error.message || 'Failed to analyze document'
      };
    }
  },

  // Generate career guidance
  generateCareerGuidance: async (userProfile, goals, context = {}) => {
    try {
      const groq = getGroqClient();
      
      const systemPrompt = `You are Emmaus's AI Career Advisor. Provide personalized career guidance based on:
- User's educational background
- Career goals and aspirations
- Current skills and experience
- Market trends and opportunities

Be encouraging, specific, and provide actionable next steps.`;

      const userContext = `
User Profile: ${JSON.stringify(userProfile)}
Career Goals: ${goals}
Additional Context: ${JSON.stringify(context)}
`;

      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: `Please provide career guidance for this user:\n\n${userContext}`
          }
        ],
        model: 'llama-3.1-8b-instant',
        temperature: 0.6,
        max_tokens: 2000
      });

      return {
        success: true,
        data: {
          guidance: response.choices[0].message.content,
          usage: response.usage
        }
      };
    } catch (error) {
      console.error('Groq Career Guidance Error:', error);
      return {
        success: false,
        error: error.message || 'Failed to generate career guidance'
      };
    }
  },

  // Health check
  checkHealth: async () => {
    try {
      console.log('🏥 Starting Groq health check...');
      const groq = getGroqClient();
      
      console.log('📡 Sending test message to Groq...');
      const response = await groq.chat.completions.create({
        messages: [
          {
            role: 'user',
            content: 'Hello, are you working?'
          }
        ],
        model: 'llama-3.1-8b-instant',
        max_tokens: 10
      });

      console.log('✅ Groq health check successful!');
      return {
        success: true,
        status: 'healthy',
        model: 'llama-3.1-8b-instant',
        response: response.choices[0].message.content
      };
    } catch (error) {
      console.error('❌ Groq health check failed:', error);
      return {
        success: false,
        status: 'unhealthy',
        error: error.message
      };
    }
  }
};

export default groqApi;
