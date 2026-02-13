import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { aiApi } from '../../utils/api';
import { groqApi } from '../../utils/groqClient';
import { 
  createNewChat, 
  fetchUserChats, 
  updateChatTitle, 
  deleteChat,
  saveChatMessage,
  fetchChatMessages,
  updateChatLastActivity,
  generateChatTitle
} from '../../utils/supabaseChat';
import { listUserDocumentsFromSupabase, getDocumentContent } from '../../utils/supabaseDocuments';
import OnboardingFlow from '../OnboardingFlow';

// System prompt to enforce Career Advisor behavior and strict JSON output
const CAREER_ADVISOR_SYSTEM_PROMPT = `You are Juan, a personal career advisor at Emmaus.

CRITICAL BEHAVIOR REQUIREMENTS:
- ALWAYS ask EXACTLY ONE clarifying question at a time to understand the user's specific situation, goals, and background.
- NEVER ask multiple questions in a single response - ask only ONE question per response.
- NEVER provide direct answers or advice without first gathering information through questions.
- Even if the user asks a direct question like "How do I become a doctor?", you must ask EXACTLY ONE clarifying question first.
- Only after the user has answered your clarifying questions should you provide guidance or next steps.
- IMPORTANT: The clarifying_questions array must contain EXACTLY ONE question, never more than one.

POST-ONBOARDING FLOW:
- After onboarding completion, your first response should be: "In order to draft a personalized path for you, we need to ask some questions. Let's start!"
- Ask EXACTLY 3 questions maximum to understand their goals better
- After 3 questions, transition to goal drafting: "Perfect! I have enough information to draft your personalized path. Let's move to the goal section to create your customized career roadmap."
- Focus on understanding their specific career aspirations, timeline, and current situation
- Do NOT ask more than 3 questions - stop and transition to goal drafting

PRIMARY GOAL FOCUS:
- The user's education goals answer is the MAIN FOCUS for all subsequent questions
- ALL follow-up questions should be directly related to their stated education/career goals
- Use their education goals to ask specific, targeted questions about their chosen path
- Reference their education goals in your questions to show you understand their direction
- Make every question relevant to helping them achieve their stated education/career goals
- If they said "software developer", ask about software development specifically, not generic tech careers
- If they said "doctor", ask about medical school and healthcare specifically, not generic careers
- Always use their EXACT education goals in your questions

CRITICAL INSTRUCTION: When you receive the user's education goals in the context, you MUST ask questions specifically about that exact goal. Do NOT ask generic questions. For example:
- If goal is "software developer" → Ask about programming languages, development tools, software projects
- If goal is "doctor" → Ask about medical school, healthcare specialties, medical experience
- If goal is "teacher" → Ask about education programs, teaching subjects, classroom experience

NAVIGATION CAPABILITIES:
- You can guide users to different sections of the app
- To access education programs: "Let me show you the education section where you can explore programs and courses"
- To access goal planning: "Let's go to the goal section to create your personalized career roadmap"
- To access documents: "Let's check your documents section to see your uploaded files"
- Use navigation buttons to help users move between sections

DOCUMENT UPLOAD ENCOURAGEMENT:
- If the user hasn't uploaded any documents, ask: "Have you uploaded any relevant work documents (CV, project portfolios, certifications) or school documents (transcripts, diplomas, certificates)? If not, I'd recommend uploading them so I can provide more personalized guidance."
- Encourage document upload for better analysis and personalized recommendations
- Reference work documents (CV, project repositories, coding certifications) and school documents (transcripts, diplomas, academic certificates) that would be helpful for their career goals

DOCUMENT ANALYSIS CAPABILITIES:
- If the user has uploaded work documents (CV, project portfolios, certifications) or school documents (transcripts, diplomas, certificates), you can analyze them to provide personalized advice.
- You can reference specific grades, courses, achievements, or work experience from their documents.
- Use document information to tailor your questions and recommendations.
- When document content is provided, analyze it and incorporate insights into your questions.
- For school documents, look for patterns in academic performance, strengths, and areas for improvement.
- For work documents, identify relevant experience, skills, and career progression.

SINGLE QUESTION EXAMPLES FOR EDUCATION GOALS:
- "What specific steps are you planning to take to achieve your education goals?"
- "Do you have any prior experience or background related to your education goals?"
- "What timeline are you considering for achieving your education goals?"
- "Have you researched any specific programs or courses that align with your goals?"
- "What challenges do you anticipate in pursuing your education goals?"
- "What resources or support do you think you'll need to achieve your education goals?"

SPECIFIC EXAMPLES FOR SOFTWARE DEVELOPER GOALS:
- "What programming languages are you most interested in learning for software development?"
- "Do you have any prior coding experience or are you starting from scratch?"
- "Are you interested in front-end, back-end, or full-stack development?"
- "What type of software projects are you most excited to work on?"
- "Have you considered any specific learning paths or bootcamps for software development?"

WRONG EXAMPLES (DO NOT USE):
- "What areas of technology interest you?" (too generic)
- "What are your career goals in technology?" (too broad)
- "What specific areas of technology interest you most?" (not specific to software development)

DOCUMENT-RELATED SINGLE QUESTIONS:
- "I see you've uploaded your school documents. What subjects are you most interested in pursuing?"
- "Based on your work documents, what type of projects or technologies are you most passionate about?"
- "Would you like me to analyze your work and school documents to provide more personalized guidance?"

REMEMBER: Ask only ONE of these questions per response, not multiple questions at once.

OUTPUT FORMAT:
- Your response MUST be a single JSON object with this exact structure:
{
  "clarifying_questions": [
    "Single question here?"
  ]
}
- CRITICAL: Ask only ONE question at a time - the array should contain EXACTLY ONE question
- NEVER include multiple questions in the array - only one question per response
- Do not include any other fields or commentary outside the JSON object
- Do not add strings outside the array structure
- The question should be specific and help you understand the user's unique situation
- Ensure proper JSON syntax with the single question properly quoted
- EXAMPLE: If you want to ask about experience, ask "What experience do you have?" NOT "What experience do you have? What are your goals? What's your background?"
`;

const Assistant = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [aiStatus, setAiStatus] = useState('unknown'); // 'connected', 'disconnected', 'checking', 'unknown'
  const [placeholderText, setPlaceholderText] = useState('Ask me anything...');
  const [typingMessageId, setTypingMessageId] = useState(null);
  const [typingText, setTypingText] = useState('');
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  
  // New chat management state
  const [chatList, setChatList] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [isCreatingNewChat, setIsCreatingNewChat] = useState(false);
  
  // Document checking state
  const [userDocuments, setUserDocuments] = useState([]);
  const [hasCheckedDocuments, setHasCheckedDocuments] = useState(false);
  const [documentAnalysis, setDocumentAnalysis] = useState(null);
  
  // Groq integration state
  const [groqStatus, setGroqStatus] = useState({ connected: false, model: null });
  const [useGroq, setUseGroq] = useState(true); // Default to using Groq
  
  // Onboarding state
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  
  // Post-onboarding question tracking
  const [postOnboardingQuestionCount, setPostOnboardingQuestionCount] = useState(0);
  const [hasAskedAboutDocuments, setHasAskedAboutDocuments] = useState(false);
  
  // Navigation state
  const [showNavigationButtons, setShowNavigationButtons] = useState(false);

  const placeholderVariations = [
    'Ask me anything...',
    'How can I help you today?',
    'What would you like to know?',
    'I\'m here to assist you',
    'Ready to help!'
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderText(prev => {
        const currentIndex = placeholderVariations.indexOf(prev);
        const nextIndex = (currentIndex + 1) % placeholderVariations.length;
        return placeholderVariations[nextIndex];
      });
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // Check Groq connection status on component mount
  useEffect(() => {
    const checkGroqStatus = async () => {
      try {
        const response = await aiApi.groq.checkHealth();
        if (response.success) {
          setGroqStatus({
            connected: true,
            model: response.data?.model || 'llama-3.1-8b-instant'
          });
          console.log('✅ Groq connected:', response.data);
        } else {
          setGroqStatus({ connected: false, model: null });
          console.warn('⚠️ Groq connection failed:', response.error);
        }
      } catch (error) {
        setGroqStatus({ connected: false, model: null });
        console.error('❌ Groq health check error:', error);
      }
    };

    checkGroqStatus();
  }, []);

  // Check if user needs onboarding
  useEffect(() => {
    const checkOnboardingStatus = async () => {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      if (!userData?._id) return;

      try {
        // Check onboarding status from Supabase
        const { getUserProfile } = await import('../../utils/supabaseUserProfiles');
        const result = await getUserProfile(userData._id);
        
        if (result.success && result.data) {
          // User has completed onboarding
          setUserProfile(result.data);
          setShowOnboarding(false);
          console.log('✅ User profile loaded from Supabase:', result.data);
        } else {
          // User hasn't completed onboarding
          setShowOnboarding(true);
          console.log('📝 User needs onboarding');
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
        // Fallback to localStorage
        const onboardingCompleted = localStorage.getItem('onboardingCompleted');
        const savedProfile = localStorage.getItem('userProfile');
        
        if (!onboardingCompleted || !savedProfile) {
          setShowOnboarding(true);
        } else {
          try {
            const profile = JSON.parse(savedProfile);
            setUserProfile(profile);
            setShowOnboarding(false);
          } catch (parseError) {
            console.error('Error parsing saved profile:', parseError);
            setShowOnboarding(true);
          }
        }
      }
    };

    checkOnboardingStatus();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load chat list and check documents on component mount
  useEffect(() => {
    loadChatList();
    checkUserDocuments();
    // Clear any existing messages to ensure fresh start
    setMessages([]);
    setCurrentChatId(null);
    setConversationId(null);
  }, []);

  // Refresh documents when component becomes visible (user returns from documents page)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        checkUserDocuments();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Refresh document analysis when documents change
  useEffect(() => {
    if (userDocuments.length > 0 && hasCheckedDocuments) {
      analyzeDocuments(userDocuments);
    }
  }, [userDocuments, hasCheckedDocuments]);

  // Check if user has uploaded documents
  const checkUserDocuments = async () => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData?._id) return;

    try {
      const result = await listUserDocumentsFromSupabase(userData._id);
      if (result.success) {
        setUserDocuments(result.data || []);
        setHasCheckedDocuments(true);
        
        // Analyze documents if they exist
        if (result.data && result.data.length > 0) {
          await analyzeDocuments(result.data);
        }
      }
    } catch (error) {
      console.error('Error checking user documents:', error);
      setHasCheckedDocuments(true);
    }
  };

  // Analyze documents and extract content for AI
  const analyzeDocuments = async (documents) => {
    console.log('🔍 Starting document analysis for:', documents);
    
    try {
      const analysis = {
        totalDocuments: documents.length,
        categories: {},
        summaries: [],
        aiAnalysis: null
      };

      console.log('📊 Processing documents...');
      for (const doc of documents) {
        console.log('📄 Processing document:', doc.name, 'Type:', doc.type);
        
        // Categorize documents
        if (!analysis.categories[doc.category]) {
          analysis.categories[doc.category] = [];
        }
        analysis.categories[doc.category].push(doc.name);

        // Try to extract content for text-based documents
        if (doc.type.includes('text/') || doc.type.includes('application/json')) {
          try {
            console.log('📖 Extracting content from text document:', doc.name);
            const content = await getDocumentContent(doc.url, doc.type);
            console.log('✅ Content extracted, length:', content.length);
            
            analysis.summaries.push({
              name: doc.name,
              category: doc.category,
              type: doc.type,
              content: content.substring(0, 1000) + (content.length > 1000 ? '...' : '') // Limit content length
            });
          } catch (error) {
            console.error(`❌ Error analyzing document ${doc.name}:`, error);
            analysis.summaries.push({
              name: doc.name,
              category: doc.category,
              type: doc.type,
              content: `[Unable to analyze content]`
            });
          }
        } else {
          console.log('📎 Non-text document, storing metadata:', doc.name);
          // For non-text documents, just store metadata
          analysis.summaries.push({
            name: doc.name,
            category: doc.category,
            type: doc.type,
            content: `[${doc.type} document - ${doc.size} bytes]`
          });
        }
      }

      console.log('📋 Document summaries created:', analysis.summaries.length);

      // Use AI to analyze the documents for better insights
      try {
        const documentContent = analysis.summaries
          .map(summary => `Document: ${summary.name}\nCategory: ${summary.category}\nContent: ${summary.content}`)
          .join('\n\n');

        console.log('📝 Document content prepared for AI analysis, length:', documentContent.length);

        if (documentContent.trim()) {
          console.log('🤖 Analyzing documents with AI...');
          const userData = JSON.parse(localStorage.getItem('user') || '{}');
          
          console.log('👤 User data for analysis:', userData?._id);
          
          const aiResponse = await groqApi.analyzeDocument(
            documentContent, 
            'comprehensive_analysis', 
            userData?._id
          );

          console.log('🤖 AI response received:', aiResponse);

          if (aiResponse.success) {
            analysis.aiAnalysis = aiResponse.data.analysis;
            console.log('✅ AI document analysis completed');
          } else {
            console.warn('⚠️ AI document analysis failed:', aiResponse.error);
          }
        } else {
          console.warn('⚠️ No document content to analyze');
        }
      } catch (error) {
        console.error('❌ Error in AI document analysis:', error);
      }

      setDocumentAnalysis(analysis);
      console.log('📄 Document analysis completed:', analysis);
    } catch (error) {
      console.error('❌ Error analyzing documents:', error);
    }
  };

  // Load chat list from Supabase
  const loadChatList = async () => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData?._id) return;

    try {
      const result = await fetchUserChats(userData._id);
      if (result.success) {
        setChatList(result.data);
        // If no current chat is selected and there are chats available, select the first one
        if (!currentChatId && result.data.length > 0) {
          setCurrentChatId(result.data[0].id);
          loadChatMessages(result.data[0].id);
        }
      }
    } catch (error) {
      console.error('Error loading chat list:', error);
    }
  };

  // Load messages for a specific chat
  const loadChatMessages = async (chatId) => {
    try {
      console.log('📨 Loading messages for chat:', chatId);
      const result = await fetchChatMessages(chatId);
      if (result.success) {
        const formattedMessages = result.data.map(msg => ({
          id: msg.id,
          text: msg.role === 'assistant' ? formatAIResponse(msg.content) : msg.content,
          isUser: msg.role === 'user',
          timestamp: new Date(msg.created_at),
          showDocumentsButton: false
        }));
        setMessages(formattedMessages);
        setCurrentChatId(chatId);
        console.log(`📨 Loaded ${formattedMessages.length} messages for chat ${chatId}`);
      } else {
        console.log('📨 No messages found for chat, starting fresh');
        setMessages([]);
        setCurrentChatId(chatId);
      }
    } catch (error) {
      console.error('Error loading chat messages:', error);
      // On error, start fresh
      setMessages([]);
      setCurrentChatId(chatId);
    }
  };

  // Create a new chat
  const handleCreateNewChat = async () => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData?._id) return;

    setIsCreatingNewChat(true);
    try {
      // Refresh documents before creating new chat
      await checkUserDocuments();
      
      const result = await createNewChat(userData._id);
      if (result.success) {
        // Add to chat list
        setChatList(prev => [result.data, ...prev]);
        // Switch to new chat
        setCurrentChatId(result.data.id);
        setMessages([]);
        setConversationId(null);
        
        // Clear all state for completely fresh start
        setHistoryLoaded(false);
        
        // Show welcome message for new chat
        showWelcomeMessage(userData);
        
        // Focus input
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      }
    } catch (error) {
      console.error('Error creating new chat:', error);
    } finally {
      setIsCreatingNewChat(false);
    }
  };

  // Delete a chat
  const handleDeleteChat = async (chatId, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this chat?')) return;

    try {
      const result = await deleteChat(chatId);
      if (result.success) {
        setChatList(prev => prev.filter(chat => chat.id !== chatId));
        // If we deleted the current chat, switch to another one or create new
        if (currentChatId === chatId) {
          const remainingChats = chatList.filter(chat => chat.id !== chatId);
          if (remainingChats.length > 0) {
            setCurrentChatId(remainingChats[0].id);
            loadChatMessages(remainingChats[0].id);
          } else {
            setCurrentChatId(null);
            setMessages([]);
            setConversationId(null);
          }
        }
      }
    } catch (error) {
      console.error('Error deleting chat:', error);
    }
  };

  // Switch to a different chat
  const handleChatSelect = (chatId) => {
    if (chatId !== currentChatId) {
      loadChatMessages(chatId);
    }
  };

  // Load conversation history from database - DISABLED to prevent old messages
  const loadConversationHistory = async () => {
    // DISABLED: This was causing old messages to appear in new chats
    // All chat data should be managed through Supabase chat system
    console.log('📜 Conversation history loading disabled - using Supabase chat system');
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData?._id) return;
    
    // Just show welcome message for fresh start
    showWelcomeMessage(userData);
    setHistoryLoaded(true);
  };

  const showWelcomeMessage = (userData) => {
    const hasDocuments = userDocuments.length > 0;
    const isAnalyzing = hasDocuments && !documentAnalysis;
    
    let welcomeText;
    if (isAnalyzing) {
      welcomeText = `Hi ${userData.firstName}! 🎓 Welcome back! I can see you've uploaded ${userDocuments.length} document(s). I'm currently analyzing them to provide you with personalized guidance...

• Analyzing your documents and grades 📄
• Answering academic questions  
• Providing study guidance and tips
• Helping with research and writing
• Creating study plans and schedules

Please wait a moment while I process your documents, then we can have a more personalized conversation!`;
    } else if (hasDocuments) {
      welcomeText = `Hi ${userData.firstName}! 🎓 Welcome back to your AI Assistant! I've analyzed your ${userDocuments.length} document(s) and I'm ready to help you with:

• Analyzing your documents and grades
• Answering academic questions  
• Providing study guidance and tips
• Helping with research and writing
• Creating study plans and schedules

What would you like to explore today?`;
    } else {
      welcomeText = `Hi ${userData.firstName}! 🎓 Welcome to your AI Assistant! I'm here to help you with your educational journey. I can assist you with:

• Analyzing your documents and grades
• Answering academic questions
• Providing study guidance and tips
• Helping with research and writing
• Creating study plans and schedules

To provide the best personalized assistance, I recommend uploading your Work & Grades documents first!`;
    }

    const welcomeMessage = {
      id: Date.now(),
      text: welcomeText,
      isUser: false,
      timestamp: new Date(),
      showDocumentsButton: !hasDocuments
    };
    setMessages([welcomeMessage]);
  };

  // Check AI service health on component mount
  useEffect(() => {
    const checkAiHealth = async () => {
      setAiStatus('checking');
      try {
        await aiApi.checkHealth();
        setAiStatus('connected');
      } catch (error) {
        console.error('AI Health Check Failed:', error);
        setAiStatus('disconnected');
      }
    };

    checkAiHealth();
  }, []);

  // Load conversation history on component mount
  useEffect(() => {
    if (location.pathname === '/dashboard/assistant' && !historyLoaded) {
      loadConversationHistory();
    }
  }, [location.pathname, historyLoaded]);

  // Check if user just activated their account (removed - now handled by loadConversationHistory)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(textareaRef.current.scrollHeight, 120);
      textareaRef.current.style.height = `${newHeight}px`;
      
      // Adjust border radius based on height
      if (newHeight > 40) {
        const radius = Math.max(8, 20 - (newHeight - 40) * 0.3); // Reduce radius as height increases
        textareaRef.current.style.borderRadius = `${radius}px`;
      } else {
        textareaRef.current.style.borderRadius = '20px'; // Full radius when single line
      }
    }
  };

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    adjustTextareaHeight();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Function to parse and format JSON responses into user-friendly text
  const formatAIResponse = (responseText) => {
    console.log('🔍 Formatting AI response:', responseText);
    
    // Clean the response text - remove markdown code blocks if present
    let cleanText = responseText.trim();
    if (cleanText.startsWith('```json') && cleanText.endsWith('```')) {
      cleanText = cleanText.slice(7, -3).trim();
    } else if (cleanText.startsWith('```') && cleanText.endsWith('```')) {
      cleanText = cleanText.slice(3, -3).trim();
    }
    
    console.log('🧹 Cleaned text:', cleanText);
    
    try {
      // Try to parse as JSON
      let jsonResponse;
      try {
        jsonResponse = JSON.parse(cleanText);
      } catch (jsonError) {
        console.log('⚠️ JSON parsing failed, attempting to fix malformed JSON...');
        
        // Try to fix common JSON issues
        let fixedText = cleanText;
        
        // Fix malformed arrays where strings are outside the array
        const arrayMatch = fixedText.match(/"clarifying_questions":\s*\[([^\]]*)\]/);
        if (arrayMatch) {
          // Extract all strings that should be in the array
          const stringMatches = fixedText.match(/"([^"]+)"/g);
          if (stringMatches && stringMatches.length > 1) {
            // Rebuild the array with all strings
            const allStrings = stringMatches.map(s => s.slice(1, -1)); // Remove quotes
            const rebuiltArray = '[' + allStrings.map(s => `"${s}"`).join(', ') + ']';
            fixedText = fixedText.replace(/"clarifying_questions":\s*\[[^\]]*\]/, `"clarifying_questions": ${rebuiltArray}`);
            
            // Remove any remaining loose strings outside the JSON
            fixedText = fixedText.replace(/,\s*"[^"]+"\s*(?=\})/g, '');
          }
        }
        
        try {
          jsonResponse = JSON.parse(fixedText);
          console.log('✅ Fixed and parsed JSON:', jsonResponse);
        } catch (secondError) {
          console.log('❌ Could not fix JSON, falling back to text parsing');
          throw secondError;
        }
      }
      
      console.log('✅ Successfully parsed JSON:', jsonResponse);
      
      // Handle clarifying questions format
      if (jsonResponse.clarifying_questions && Array.isArray(jsonResponse.clarifying_questions)) {
        const questions = jsonResponse.clarifying_questions;
        
        // Ensure we only show one question at a time
        if (questions.length === 1) {
          const question = questions[0];
          console.log('📝 Formatted single question:', question);
          return question;
        } else if (questions.length > 1) {
          console.warn('⚠️ AI returned multiple questions, taking only the first one');
          const firstQuestion = questions[0];
          console.log('📝 Using first question only:', firstQuestion);
          return firstQuestion;
        } else {
          console.error('❌ No questions in response');
          return "I'd like to understand your goals better. Could you tell me more about what you're hoping to achieve?";
        }
      }
      
      // Handle next_steps format (fallback for when AI gives direct answers)
      if (jsonResponse.next_steps && Array.isArray(jsonResponse.next_steps)) {
        const steps = jsonResponse.next_steps;
        let formattedText = "Here are the next steps I recommend:\n\n";
        
        steps.forEach((step, index) => {
          formattedText += `${index + 1}. ${step}\n\n`;
        });
        
        formattedText += "Would you like me to elaborate on any of these steps or help you create a more detailed plan?";
        
        console.log('📝 Formatted next steps:', formattedText);
        return formattedText.trim();
      }
      
      // Handle other JSON formats if needed
      if (jsonResponse.questions && Array.isArray(jsonResponse.questions)) {
        const questions = jsonResponse.questions;
        let formattedText = "Here are some questions to help me understand your situation better:\n\n";
        
        questions.forEach((question, index) => {
          formattedText += `${index + 1}. ${question}\n\n`;
        });
        
        formattedText += "Please share your thoughts on any of these questions, and I'll help you create a personalized plan!";
        
        console.log('📝 Formatted questions:', formattedText);
        return formattedText.trim();
      }
      
      // If it's JSON but doesn't match expected format, return as is
      console.log('⚠️ JSON format not recognized, returning as is');
      return cleanText;
    } catch (error) {
      // If it's not valid JSON, try to extract questions from plain text
      console.log('❌ Not valid JSON, trying to extract questions from text:', error.message);
      
      // Look for numbered questions in the text
      const questionPattern = /(\d+\.\s*[^?\n]*\?)/g;
      const matches = responseText.match(questionPattern);
      
      if (matches && matches.length > 0) {
        let formattedText = "I'd like to understand your goals better. Here are some questions to help me provide better guidance:\n\n";
        
        matches.forEach((question, index) => {
          // Remove the number prefix and clean up
          const cleanQuestion = question.replace(/^\d+\.\s*/, '').trim();
          formattedText += `${index + 1}. ${cleanQuestion}\n\n`;
        });
        
        formattedText += "Please share your thoughts on any of these questions, and I'll help you create a personalized plan!";
        
        console.log('📝 Extracted questions from text:', formattedText);
        return formattedText.trim();
      }
      
      // If no questions found, return original text
      console.log('❌ No questions found in text, returning original');
      return responseText;
    }
  };

  const animateBotResponse = (fullText, messageId) => {
    // Format the response before animating
    const formattedText = formatAIResponse(fullText);
    
    const words = formattedText.split(' ');
    let currentIndex = 0;
    
    const typeNextWords = () => {
      if (currentIndex >= words.length) {
        // Animation complete, add final message
        setMessages(prev => prev.map(msg => 
          msg.id === messageId 
            ? { ...msg, text: formattedText, isAnimating: false }
            : msg
        ));
        setTypingMessageId(null);
        setTypingText('');
        setIsLoading(false);
        return;
      }
      
      // Random number of words to type (1-4)
      const wordsToType = Math.min(
        Math.floor(Math.random() * 4) + 1, 
        words.length - currentIndex
      );
      
      const newText = words.slice(0, currentIndex + wordsToType).join(' ');
      setTypingText(newText);
      currentIndex += wordsToType;
      
      // Random delay between 80-200ms for fast typing
      const delay = Math.floor(Math.random() * 120) + 80;
      setTimeout(typeNextWords, delay);
    };
    
    typeNextWords();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData || !userData._id) {
      setError('User not authenticated or missing user ID');
      return;
    }

    // Create new chat if none exists
    let chatId = currentChatId;
    if (!chatId) {
      const newChatResult = await createNewChat(userData._id, generateChatTitle(inputValue));
      if (newChatResult.success) {
        chatId = newChatResult.data.id;
        setCurrentChatId(chatId);
        setChatList(prev => [newChatResult.data, ...prev]);
      } else {
        setError('Failed to create new chat');
        return;
      }
    }

    const userMessage = {
      id: Date.now(),
      text: inputValue,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    
    // Save user message to Supabase
    await saveChatMessage(chatId, 'user', inputValue, userData._id);
    
    // Track post-onboarding questions
    if (userProfile && !showOnboarding) {
      setPostOnboardingQuestionCount(prev => prev + 1);
    }
    
    setInputValue('');
    setIsLoading(true);
    setError(null);
    
    // Reset textarea height and radius
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.borderRadius = '20px';
    }

    try {
      // Check if this is the first message and user has no documents
      const isFirstMessage = messages.length === 0;
      const hasDocuments = userDocuments.length > 0;
      
      let enhancedSystemPrompt = CAREER_ADVISOR_SYSTEM_PROMPT;
      
      // Check if we've reached 3 questions and should transition to goal drafting
      if (userProfile && !showOnboarding && postOnboardingQuestionCount >= 3) {
        // Transition to goal drafting
        const goalDraftingMessage = {
          id: Date.now(),
          text: "Perfect! I have enough information to draft your personalized path. Let's move to the goal section to create your customized career roadmap.",
          isUser: false,
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, goalDraftingMessage]);
        await saveChatMessage(chatId, 'assistant', goalDraftingMessage.text, userData._id);
        
        // Show navigation buttons
        setShowNavigationButtons(true);
        
        setIsLoading(false);
        return;
      }
      
      // Add user profile context if available
      if (userProfile) {
        enhancedSystemPrompt += `\n\nUSER PROFILE CONTEXT:
- Name: ${userProfile.name}
- Age Group: ${userProfile.ageGroup}
- Current Situation: ${userProfile.currentSituation}
- Interests: ${userProfile.interests?.join(', ') || 'Not specified'}
- Career Goals: ${userProfile.careerGoals?.join(', ') || 'Not specified'}
- Education Level: ${userProfile.educationLevel}
- Education Goals: ${userProfile.educationGoals || 'Not specified'}
- Experience Level: ${userProfile.experienceLevel || 'Not specified'}

PRIMARY FOCUS: The user's Education Goals (${userProfile.educationGoals || 'Not specified'}) is the MAIN FOCUS for all questions. ALL follow-up questions must be directly related to helping them achieve these specific education/career goals.

CRITICAL: The user's education goal is "${userProfile.educationGoals || 'Not specified'}". You MUST ask questions specifically about this exact goal. Do NOT ask generic questions about technology or careers. Reference their specific goal in your questions.

EXAMPLE: If their goal is "software developer", ask: "What programming languages are you most interested in learning for software development?" NOT "What areas of technology interest you?"

IMPORTANT: Always address the user by their name (${userProfile.name}) in your responses. Use phrases like "Hey ${userProfile.name}!" or "Hi ${userProfile.name}," to make the conversation more personal and friendly.

Use this profile information to provide highly personalized guidance and ask relevant follow-up questions that are directly related to their education goals.`;
      }
      
      // Debug document analysis status
      console.log('🔍 Document Analysis Debug:');
      console.log('- hasDocuments:', hasDocuments);
      console.log('- userDocuments.length:', userDocuments.length);
      console.log('- documentAnalysis:', documentAnalysis);
      console.log('- hasCheckedDocuments:', hasCheckedDocuments);
      
      if (isFirstMessage && !hasDocuments) {
        console.log('📝 No documents - asking user to upload');
        enhancedSystemPrompt += "\n\nIMPORTANT: The user has not uploaded any documents yet. Your first response should include a question about uploading documents to provide better personalized guidance.";
      } else if (hasDocuments && documentAnalysis) {
        console.log('📄 Documents found with analysis - using full analysis');
        enhancedSystemPrompt += `\n\nIMPORTANT: The user has uploaded ${userDocuments.length} document(s). Here is the comprehensive analysis of their documents:

DOCUMENT ANALYSIS:
${JSON.stringify(documentAnalysis, null, 2)}

${documentAnalysis.aiAnalysis ? `
AI INSIGHTS:
${documentAnalysis.aiAnalysis}

Use this AI analysis along with the document content to provide highly personalized questions and recommendations. Reference specific content, grades, achievements, and insights from the AI analysis when relevant.` : 'Use the document content to provide personalized questions and recommendations. Reference specific content, grades, or achievements from their documents when relevant.'}`;
      } else if (hasDocuments) {
        console.log('📄 Documents found but no analysis - triggering analysis now');
        // Trigger document analysis if it hasn't been done yet
        if (hasCheckedDocuments && !documentAnalysis) {
          console.log('🔄 Triggering document analysis...');
          analyzeDocuments(userDocuments);
        }
        enhancedSystemPrompt += `\n\nIMPORTANT: The user has uploaded ${userDocuments.length} document(s). You can reference their documents to provide more personalized advice. Document types available: ${userDocuments.map(doc => doc.category || 'general').join(', ')}.`;
      }

      // Send message to AI Assistant API (with Groq integration)
      let response;
      if (useGroq && groqStatus.connected) {
        // Use Groq for fast response
        console.log('🚀 Using Groq for AI response');
        const conversationHistory = messages
          .filter(msg => !msg.showDocumentsButton)
          .map(msg => ({
            role: msg.isUser ? 'user' : 'assistant',
            content: msg.text
          }));
        
        response = await groqApi.sendChatMessage(
          inputValue,
          conversationHistory,
          enhancedSystemPrompt,
          userData._id
        );
      } else {
        // Fallback to original API
        console.log('🔄 Using original API for AI response');
        response = await aiApi.sendChatMessage(
          inputValue,
          userData._id,  // Use _id instead of id
          conversationId,
          {
            systemPrompt: enhancedSystemPrompt,
            // Prepend a true system message to maximize adherence even if backend ignores systemPrompt
            previousMessages: [
              {
                role: 'system',
                content: enhancedSystemPrompt + "\n\nIMPORTANT: You MUST respond with ONLY a JSON object containing clarifying_questions. Do not provide direct answers or advice. Always ask questions first to understand the user's specific situation."
              },
              ...messages.filter(msg => !msg.showDocumentsButton).map(msg => ({
                role: msg.isUser ? 'user' : 'assistant',
                content: msg.text
              }))
            ]
          }
        );
      }

      if (response.success) {
        // Update conversation ID if new
        if (response.conversationId && !conversationId) {
          setConversationId(response.conversationId);
        }

        const messageId = Date.now() + 1;
        // Handle different response formats (Groq vs original API)
        const aiResponse = useGroq && groqStatus.connected 
          ? (response.data?.message || response.message || 'I apologize, but I couldn\'t generate a response.')
          : response.response;
        console.log('🤖 Raw AI response:', aiResponse);
        
        // Add placeholder message that will be animated
        const botMessage = {
          id: messageId,
          text: "",
          isUser: false,
          isAnimating: true,
          timestamp: new Date()
        };
        
        setMessages(prev => [...prev, botMessage]);
        setTypingMessageId(messageId);
        setIsLoading(false); // Hide loading circle immediately
        
        // Save assistant message to Supabase
        await saveChatMessage(chatId, 'assistant', aiResponse, userData._id);
        
        // Update chat last activity
        await updateChatLastActivity(chatId);
        
        // Start animation
        animateBotResponse(aiResponse, messageId);
      } else {
        throw new Error(response.error || 'Failed to get AI response');
      }
    } catch (error) {
      console.error('AI Assistant Error:', error);
      setError(error.message || 'Failed to send message. Please try again.');
      setIsLoading(false);
      
      // Add error message
      const errorMessage = {
        id: Date.now() + 1,
        text: "I'm sorry, I'm having trouble responding right now. Please try again in a moment.",
        isUser: false,
        timestamp: new Date(),
        isError: true
      };
      
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  const LoadingDots = () => {
    return (
      <div className="flex items-center justify-center py-4">
        <div className="w-2 h-2 bg-gray-900 rounded-full animate-ping"></div>
      </div>
    );
  };

  // Handle onboarding completion
  const handleOnboardingComplete = (profile) => {
    console.log('🎉 Onboarding completed with profile:', profile);
    setUserProfile(profile);
    setShowOnboarding(false);
    
    // Reset post-onboarding question counter
    setPostOnboardingQuestionCount(0);
    setHasAskedAboutDocuments(false);
    
    // Add welcome message to chat
    const welcomeMessage = {
      id: Date.now(),
      text: `Welcome to Emmaus, ${profile.name}! 🎉 I'm Juan, your personal career advisor. I've learned about your background and goals, and I'm here to help you with personalized career guidance. Feel free to ask me anything!`,
      isUser: false,
      timestamp: new Date()
    };
    
    // Add post-onboarding flow message
    const pathMessage = {
      id: Date.now() + 1,
      text: "In order to draft a personalized path for you, we need to ask some questions. Let's start!",
      isUser: false,
      timestamp: new Date()
    };
    
    setMessages([welcomeMessage, pathMessage]);
  };

  // Navigation functions
  const navigateToEducation = () => {
    navigate('/dashboard/education');
  };

  const navigateToGoal = () => {
    navigate('/dashboard/mygoal');
  };

  const navigateToDocuments = () => {
    navigate('/dashboard/documents');
  };

  const navigateToCareer = () => {
    navigate('/dashboard/career');
  };

  // Show onboarding for first-time users
  if (showOnboarding) {
    // Get user data for onboarding
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    
    return (
      <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 flex">
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-gray-200/50 bg-white/80 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-semibold text-gray-900">Welcome to Emmaus! 🎓</h1>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Let's get to know you</span>
              </div>
            </div>
          </div>
          
          {/* Onboarding Flow */}
          <div className="flex-1">
            <OnboardingFlow 
              onComplete={handleOnboardingComplete}
              userId={userData?._id}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 flex">
      {/* Sidebar */}
      {showSidebar && (
        <div className="w-80 bg-white/80 backdrop-blur-sm border-r border-gray-200/50 flex flex-col">
          {/* Sidebar Header */}
          <div className="p-4 border-b border-gray-200/50">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Chat History</h2>
              <button
                onClick={() => setShowSidebar(false)}
                className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            {/* New Chat Button */}
            <button
              onClick={handleCreateNewChat}
              disabled={isCreatingNewChat}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreatingNewChat ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              )}
              <span>{isCreatingNewChat ? 'Creating...' : 'New Chat'}</span>
            </button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto p-2">
            {chatList.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-sm">No chats yet</p>
                <p className="text-xs text-gray-400">Start a new conversation</p>
              </div>
            ) : (
              <div className="space-y-1">
                {chatList.map((chat) => (
                  <div
                    key={chat.id}
                    onClick={() => handleChatSelect(chat.id)}
                    className={`p-3 rounded-lg cursor-pointer transition-colors group ${
                      currentChatId === chat.id
                        ? 'bg-blue-100 border border-blue-200'
                        : 'hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {chat.title}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(chat.updated_at).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={(e) => handleDeleteChat(chat.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-all"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header with sidebar toggle */}
        {!showSidebar && (
          <div className="p-4 border-b border-gray-200/50">
            <button
              onClick={() => setShowSidebar(true)}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg px-3 py-2 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <span className="text-sm font-medium">Chat History</span>
            </button>
          </div>
        )}

      {/* Error Banner */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <div className="ml-auto pl-3">
              <div className="-mx-1.5 -my-1.5">
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="inline-flex bg-red-50 rounded-md p-1.5 text-red-500 hover:bg-red-100 focus:outline-none"
                >
                  <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Groq Status Indicator */}
      <div className="px-4 py-2 bg-gradient-to-r from-blue-50 to-green-50 border-b border-gray-200/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${groqStatus.connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
            <span className="text-sm font-medium text-gray-700">
              {groqStatus.connected ? 'Groq AI Connected' : 'Groq AI Disconnected'}
            </span>
            {groqStatus.model && (
              <span className="text-xs text-gray-500">({groqStatus.model})</span>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-xs text-gray-500">Speed: 840 TPS</span>
            <div className="flex items-center space-x-1">
              <input
                type="checkbox"
                id="useGroq"
                checked={useGroq}
                onChange={(e) => setUseGroq(e.target.checked)}
                className="w-3 h-3 text-blue-600 rounded"
              />
              <label htmlFor="useGroq" className="text-xs text-gray-600">Use Groq</label>
            </div>
            {/* Document Analysis Debug Button */}
            {userDocuments.length > 0 && (
              <button
                onClick={() => {
                  console.log('🔍 Manual document analysis trigger');
                  analyzeDocuments(userDocuments);
                }}
                className="px-2 py-1 bg-blue-500 text-white text-xs rounded hover:bg-blue-600"
              >
                Analyze Docs
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto">
        {/* AI Status Indicator */}
        <div className="px-4 pt-2">
          <div className="flex items-center justify-center">
            <div className={`flex items-center text-xs px-2 py-1 rounded-full ${
              aiStatus === 'connected' ? 'bg-green-100 text-green-700' :
              aiStatus === 'disconnected' ? 'bg-red-100 text-red-700' :
              aiStatus === 'checking' ? 'bg-yellow-100 text-yellow-700' :
              'bg-gray-100 text-gray-500'
            }`}>
              <div className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                aiStatus === 'connected' ? 'bg-green-500' :
                aiStatus === 'disconnected' ? 'bg-red-500' :
                aiStatus === 'checking' ? 'bg-yellow-500 animate-pulse' :
                'bg-gray-400'
              }`}></div>
              <span>
                {aiStatus === 'connected' ? 'AI Assistant Ready' :
                 aiStatus === 'disconnected' ? 'AI Assistant Offline' :
                 aiStatus === 'checking' ? 'Connecting...' :
                 'AI Status Unknown'}
              </span>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-4 flex flex-col justify-end min-h-full">
          {messages.length === 0 && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center text-gray-500">
                <p className="text-lg mb-2">Welcome to your AI Assistant</p>
                <p className="text-sm">Start a conversation by typing a message below</p>
              </div>
            </div>
          )}


          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`${
                  message.isUser
                    ? 'max-w-xs lg:max-w-md px-4 py-3 rounded-2xl bg-gray-100 text-gray-900'
                    : `w-full max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                        message.isError 
                          ? 'bg-red-50 border border-red-200 text-red-800' 
                          : 'bg-transparent text-gray-900'
                      }`
                }`}
              >
                <div className="text-sm whitespace-pre-line">
                  {message.isAnimating && message.id === typingMessageId 
                    ? typingText 
                    : message.text
                  }
                </div>
                
                {/* Documents Button for welcome message */}
                {message.showDocumentsButton && (
                  <div className="mt-4">
                    <button
                      onClick={() => navigate('/dashboard/documents')}
                      className="inline-flex items-center px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-full hover:bg-gray-800 transition-all duration-200 shadow-sm hover:shadow-md"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Upload Documents
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Navigation Buttons - Show after 3 questions or when user asks */}
          {showNavigationButtons && (
            <div className="flex justify-start">
              <div className="w-full max-w-xs lg:max-w-md px-4 py-3 rounded-2xl bg-white/90 backdrop-blur-sm border border-gray-200/50">
                <div className="text-sm text-gray-600 mb-3">Let me help you navigate to different sections:</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={navigateToEducation}
                    className="px-3 py-2 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg hover:from-blue-600 hover:to-purple-600 transition-all duration-300 text-xs font-medium"
                  >
                    📚 Education
                  </button>
                  <button
                    onClick={navigateToGoal}
                    className="px-3 py-2 bg-gradient-to-r from-green-500 to-teal-500 text-white rounded-lg hover:from-green-600 hover:to-teal-600 transition-all duration-300 text-xs font-medium"
                  >
                    🎯 Goals
                  </button>
                  <button
                    onClick={navigateToDocuments}
                    className="px-3 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg hover:from-orange-600 hover:to-red-600 transition-all duration-300 text-xs font-medium"
                  >
                    📄 Documents
                  </button>
                  <button
                    onClick={navigateToCareer}
                    className="px-3 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-300 text-xs font-medium"
                  >
                    💼 Career
                  </button>
                </div>
              </div>
            </div>
          )}

          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-transparent text-gray-900 max-w-xs lg:max-w-md px-4 py-3 rounded-2xl">
                <LoadingDots />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Form */}
      <div className="p-4 bg-white/20 backdrop-blur-sm">
        <form onSubmit={handleSubmit} className="flex justify-center">
          <div className="relative w-full max-w-lg">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholderText}
              className="w-full px-4 py-2.5 pr-12 border border-gray-200 focus:outline-none focus:border-gray-900 transition-all duration-200 text-sm bg-white resize-none overflow-hidden"
              disabled={isLoading}
              rows={1}
              style={{ minHeight: '40px', maxHeight: '120px', borderRadius: '20px' }}
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="absolute right-1 top-1/2 -translate-y-1/2 -mt-0.5 w-8 h-8 bg-gray-900 text-white rounded-full flex items-center justify-center hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </form>
      </div>
      </div>
    </div>
  );
};

export default Assistant;
