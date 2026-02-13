import React, { useState, useEffect, useRef } from 'react';
// import { groqApi } from '../utils/groqClient';
// import { saveChatMessage } from '../utils/supabaseChat';
import './OnboardingFlow.css';

const OnboardingFlow = ({ onComplete, userId }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [userProfile, setUserProfile] = useState({});
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const messagesEndRef = useRef(null);
  const textInputRef = useRef(null);

  const onboardingSteps = [
    {
      id: 'welcome',
      question: "Hello and welcome to Emmaus! 🎓 I'm Juan, your personal career advisor. Let's start by getting to know you better. What's your name?",
      type: 'text',
      field: 'name'
    },
    {
      id: 'age_group',
      question: "Nice to meet you! 😊 To give you the best possible guidance, what age group do you belong to?",
      type: 'multiple_choice',
      field: 'ageGroup',
      options: [
        { value: '15-18', label: '15-18 years (High school)' },
        { value: '19-25', label: '19-25 years old (College student)' },
        { value: '26-35', label: '26-35 years old (Early career)' },
        { value: '36+', label: '36+ years (Career change)' }
      ]
    },
    {
      id: 'current_situation',
      question: "Perfect! Tell us a little about your current situation. What are you doing right now?",
      type: 'multiple_choice',
      field: 'currentSituation',
      options: [
        { value: 'high_school', label: 'Studying in high school' },
        { value: 'college', label: 'Studying at college/university' },
        { value: 'working_education', label: 'Working and thinking about further education' },
        { value: 'job_seeking', label: 'Job seeking' },
        { value: 'other', label: 'Other' }
      ]
    },
    {
      id: 'interests',
      question: "Great! Now for the fun part - what interests you most? Choose everything that feels relevant:",
      type: 'multiple_select',
      field: 'interests',
      options: [
        { value: 'technology', label: 'Technology & IT' },
        { value: 'healthcare', label: 'Health & Care' },
        { value: 'business', label: 'Economy & Business' },
        { value: 'creative', label: 'Creative & Design' },
        { value: 'education', label: 'Education & Research' },
        { value: 'crafts', label: 'Crafts & Industry' },
        { value: 'service', label: 'Service & Communication' }
      ]
    },
    {
      id: 'career_goals',
      question: "What are your main career goals? You can select multiple options:",
      type: 'multiple_select',
      field: 'careerGoals',
      options: [
        { value: 'find_job', label: 'Find a job in my field' },
        { value: 'change_career', label: 'Change career path' },
        { value: 'advance_current', label: 'Advance in my current career' },
        { value: 'get_certification', label: 'Get professional certification' }
      ]
    },
    {
      id: 'education_level',
      question: "What's your current education level?",
      type: 'multiple_choice',
      field: 'educationLevel',
      options: [
        { value: 'high_school', label: 'High school diploma' },
        { value: 'some_college', label: 'Some college/university' },
        { value: 'bachelor', label: 'Bachelor\'s degree' },
        { value: 'master', label: 'Master\'s degree' },
        { value: 'phd', label: 'PhD or higher' },
        { value: 'vocational', label: 'Vocational training' }
      ]
    },
    {
      id: 'education_goals',
      question: "Excellent choice! You chose: Studying in high school. What is your main goal with education or career development in the next few years?",
      type: 'text',
      field: 'educationGoals'
    }
  ];

  useEffect(() => {
    // Initialize with welcome message only once
    if (!hasInitialized && messages.length === 0) {
      console.log('🚀 Initializing onboarding with welcome message');
      setHasInitialized(true);
      addBotMessage(onboardingSteps[0].question);
    }
  }, [hasInitialized, messages.length]);

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (messagesEndRef.current) {
      setTimeout(() => {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 100);
    }
  }, [messages, currentStep]);

  // Force scroll to bottom when component updates
  useEffect(() => {
    const scrollToBottom = () => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    };
    
    // Scroll after a short delay to ensure content is rendered
    const timeoutId = setTimeout(scrollToBottom, 200);
    return () => clearTimeout(timeoutId);
  }, [messages, currentStep]);

  // Auto-focus text input when it appears
  useEffect(() => {
    if (onboardingSteps[currentStep]?.type === 'text' && textInputRef.current) {
      setTimeout(() => {
        textInputRef.current.focus();
      }, 300);
    }
  }, [currentStep]);

  const addBotMessage = (text) => {
    console.log('📝 Adding bot message:', text);
    const message = {
      id: Date.now(),
      text,
      isUser: false,
      timestamp: new Date(),
      isOnboarding: true
    };
    setMessages(prev => {
      console.log('📝 Current messages count:', prev.length);
      return [...prev, message];
    });
  };

  const addUserMessage = (text) => {
    const message = {
      id: Date.now(),
      text,
      isUser: true,
      timestamp: new Date(),
      isOnboarding: true
    };
    setMessages(prev => [...prev, message]);
  };

  const handleTextInput = (value) => {
    const currentStepData = onboardingSteps[currentStep];
    const updatedProfile = { ...userProfile, [currentStepData.field]: value };
    setUserProfile(updatedProfile);
    addUserMessage(value);
    
    // Move to next step faster
    setTimeout(() => {
      nextStep();
    }, 800);
  };

  const handleMultipleChoice = (value, label) => {
    const currentStepData = onboardingSteps[currentStep];
    const updatedProfile = { ...userProfile, [currentStepData.field]: value };
    setUserProfile(updatedProfile);
    addUserMessage(label);
    
    // Move to next step faster
    setTimeout(() => {
      nextStep();
    }, 600);
  };

  const handleMultipleSelect = (values, labels) => {
    const currentStepData = onboardingSteps[currentStep];
    const updatedProfile = { ...userProfile, [currentStepData.field]: values };
    setUserProfile(updatedProfile);
    addUserMessage(labels.join(', '));
    
    // Move to next step faster
    setTimeout(() => {
      nextStep();
    }, 600);
  };

  const nextStep = () => {
    console.log(`🔄 Moving from step ${currentStep} to ${currentStep + 1} of ${onboardingSteps.length}`);
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(prev => prev + 1);
      const nextStepData = onboardingSteps[currentStep + 1];
      
      // Generate dynamic question with prefill data
      const dynamicQuestion = generateDynamicQuestion(nextStepData, userProfile);
      console.log(`📝 Next question: ${dynamicQuestion}`);
      addBotMessage(dynamicQuestion);
    } else {
      // Onboarding complete
      console.log('🎉 Onboarding complete!');
      completeOnboarding();
    }
  };

  const generateDynamicQuestion = (stepData, profile) => {
    let question = stepData.question;
    
    // Prefill data based on previous answers
    if (stepData.id === 'education_goals' && profile.currentSituation) {
      const situationText = getSituationText(profile.currentSituation);
      question = `Excellent choice! You chose: ${situationText}. What is your main goal with education or career development in the next few years?`;
    }
    
    if (stepData.id === 'experience_level' && profile.interests && profile.interests.length > 0) {
      const interestsText = profile.interests.map(interest => {
        const option = stepData.options?.find(opt => opt.value === interest);
        return option ? option.label : interest;
      }).join(', ');
      question = `Fantastic! Last question - how would you describe your previous experience in ${interestsText}?`;
    }
    
    return question;
  };

  const completeOnboarding = async () => {
    setIsLoading(true);
    
    try {
      // Generate personalized welcome message based on profile
      const welcomeMessage = generatePersonalizedWelcome(userProfile);
      addBotMessage(welcomeMessage);
      
      // Save onboarding data to Supabase
      await saveUserProfileToSupabase(userProfile);
      
      // Also save to localStorage as backup
      localStorage.setItem('userProfile', JSON.stringify(userProfile));
      localStorage.setItem('onboardingCompleted', 'true');
      
      // Wait a moment then complete
      setTimeout(() => {
        onComplete(userProfile);
      }, 2000);
      
    } catch (error) {
      console.error('Error completing onboarding:', error);
      // Fallback to localStorage if Supabase fails
      localStorage.setItem('userProfile', JSON.stringify(userProfile));
      localStorage.setItem('onboardingCompleted', 'true');
      onComplete(userProfile);
    } finally {
      setIsLoading(false);
    }
  };

  // Save user profile to Supabase
  const saveUserProfileToSupabase = async (profile) => {
    try {
      console.log('💾 Saving user profile to Supabase:', profile);
      
      // Import Supabase client
      const { getSupabaseClient } = await import('../utils/supabaseClient');
      const supabase = getSupabaseClient();
      
      // Save to user_profiles table
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert({
          user_id: userId,
          name: profile.name,
          age_group: profile.ageGroup,
          current_situation: profile.currentSituation,
          interests: profile.interests,
          career_goals: profile.careerGoals,
          education_level: profile.educationLevel,
          education_goals: profile.educationGoals,
          onboarding_completed: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        })
        .select();

      if (error) {
        console.error('❌ Error saving profile to Supabase:', error);
        throw error;
      }

      console.log('✅ User profile saved to Supabase:', data);
      return data;
    } catch (error) {
      console.error('❌ Failed to save profile to Supabase:', error);
      throw error;
    }
  };

  const generatePersonalizedWelcome = (profile) => {
    const { name, ageGroup, currentSituation, interests, careerGoals, educationGoals } = profile;
    
    let welcome = `Welcome to Emmaus, ${name}! 🎉\n\n`;
    welcome += `Based on your profile, I can see you're a ${ageGroup} who is currently ${getSituationText(currentSituation)}. `;
    welcome += `Your interests in ${interests?.join(', ') || 'various fields'} and goals to ${careerGoals?.join(', ') || 'achieve your dreams'} are exciting!\n\n`;
    
    if (educationGoals) {
      welcome += `I understand your education goals: ${educationGoals}. `;
    }
    
    welcome += `I'm here to help you with:\n`;
    welcome += `• Personalized career guidance\n`;
    welcome += `• Educational pathway recommendations\n`;
    welcome += `• Document analysis and feedback\n`;
    welcome += `• Study plans and goal setting\n\n`;
    welcome += `In order to draft a personalized path for you, we need to ask some questions. Let's start! 🚀`;
    
    return welcome;
  };

  const getSituationText = (situation) => {
    const situations = {
      'high_school': 'studying in high school',
      'college': 'studying at college/university',
      'working_education': 'working and considering further education',
      'job_seeking': 'seeking new opportunities',
      'other': 'exploring your options'
    };
    return situations[situation] || 'exploring your options';
  };

  const getEducationGoalText = (goal) => {
    const goals = {
      'complete_high_school': 'completing high school with good grades',
      'prepare_for_college': 'preparing for college/university',
      'explore_careers': 'exploring different career options',
      'develop_skills': 'developing specific skills',
      'find_internship': 'finding internship or work experience',
      'study_abroad': 'studying abroad or exchange programs'
    };
    return goals[goal] || 'achieving your educational goals';
  };

  const getExperienceLevelText = (level) => {
    const levels = {
      'brand_new': 'beginner',
      'basic_knowledge': 'basic knowledge',
      'some_experience': 'some experience',
      'experienced': 'experienced',
      'expert': 'expert'
    };
    return levels[level] || 'current experience';
  };

  const renderCurrentStep = () => {
    const step = onboardingSteps[currentStep];
    
    if (step.type === 'text') {
      return null; // Text input will be handled separately at the bottom
    }
    
    if (step.type === 'multiple_choice') {
      return (
        <div className="space-y-3">
          {step.options.map((option, index) => (
            <button
              key={option.value}
              onClick={() => handleMultipleChoice(option.value, option.label)}
              className="w-full text-left px-6 py-4 bg-white hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 border border-gray-200 hover:border-blue-300 rounded-2xl transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-[1.02] group button-hover"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex items-center space-x-3">
                <div className="w-6 h-6 rounded-full border-2 border-gray-300 group-hover:border-blue-500 flex items-center justify-center transition-colors">
                  <div className="w-2 h-2 rounded-full bg-transparent group-hover:bg-blue-500 transition-colors"></div>
                </div>
                <span className="text-gray-700 font-medium group-hover:text-blue-700 transition-colors">
                  {option.label}
                </span>
              </div>
            </button>
          ))}
        </div>
      );
    }
    
    if (step.type === 'multiple_select') {
      return (
        <MultipleSelectOptions
          options={step.options}
          onSelect={handleMultipleSelect}
          currentStep={currentStep}
          onboardingSteps={onboardingSteps}
        />
      );
    }
    
    return null;
  };

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-blue-50 via-white to-purple-50" style={{ height: '100vh', overflow: 'hidden' }}>
      {/* Progress Bar */}
      <div className="px-6 py-4 bg-white/80 backdrop-blur-sm border-b border-gray-200/50">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600">Getting to know you</span>
          <span className="text-sm text-gray-500">{currentStep + 1} of {onboardingSteps.length}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
          <div 
            className="progress-bar h-3 rounded-full transition-all duration-700 ease-out"
            style={{ width: `${((currentStep + 1) / onboardingSteps.length) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100" style={{ maxHeight: 'calc(100vh - 200px)' }}>
        {messages.map((message, index) => (
          <div
            key={message.id}
            className={`flex ${message.isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="flex items-start space-x-3 max-w-2xl">
              {/* Avatar */}
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                message.isUser 
                  ? 'bg-blue-500 order-2' 
                  : 'bg-gradient-to-r from-orange-400 to-pink-400'
              }`}>
                {message.isUser ? (
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
              </div>
              
              {/* Message Bubble */}
              <div
                className={`px-6 py-4 rounded-2xl shadow-lg message-bubble ${
                  message.isUser
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-800'
                }`}
              >
                <p className="whitespace-pre-wrap leading-relaxed">{message.text}</p>
                <div className={`text-xs mt-2 ${
                  message.isUser ? 'text-blue-100' : 'text-gray-500'
                }`}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          </div>
        ))}
        
        {/* Current step options (only for non-text steps) */}
        {currentStep < onboardingSteps.length && onboardingSteps[currentStep].type !== 'text' && (
          <div className="flex justify-start animate-slide-up">
            <div className="max-w-2xl">
              {renderCurrentStep()}
            </div>
          </div>
        )}
        
        {/* Loading indicator */}
        {isLoading && (
          <div className="flex justify-start animate-slide-up">
            <div className="bg-white border border-gray-200 rounded-2xl px-6 py-4 shadow-lg">
              <div className="flex items-center space-x-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
                <span className="text-sm text-gray-600 font-medium">Setting up your personalized experience...</span>
              </div>
            </div>
          </div>
        )}
        
        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
        
        {/* Scroll to bottom button */}
        <div className="flex justify-center mt-4">
          <button
            onClick={() => {
              if (messagesEndRef.current) {
                messagesEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
              }
            }}
            className="px-4 py-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors shadow-lg"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Fixed Text Input at Bottom (only for text input steps) */}
      {currentStep < onboardingSteps.length && onboardingSteps[currentStep].type === 'text' && (
        <div className="p-4 bg-white/90 backdrop-blur-sm border-t border-gray-200/50 shadow-lg">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center space-x-3">
              <div className="flex-1">
                <input
                  ref={textInputRef}
                  type="text"
                  placeholder="Type your name..."
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-800 placeholder-gray-500"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && e.target.value.trim()) {
                      handleTextInput(e.target.value.trim());
                      e.target.value = '';
                    }
                  }}
                />
              </div>
              <button
                onClick={() => {
                  if (textInputRef.current && textInputRef.current.value.trim()) {
                    handleTextInput(textInputRef.current.value.trim());
                    textInputRef.current.value = '';
                  }
                }}
                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-2xl hover:from-blue-600 hover:to-purple-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 font-semibold"
              >
                {currentStep === onboardingSteps.length - 1 ? 'Continue ✨' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Multiple select component
const MultipleSelectOptions = ({ options, onSelect, currentStep, onboardingSteps }) => {
  const [selectedValues, setSelectedValues] = useState([]);
  const [selectedLabels, setSelectedLabels] = useState([]);

  const handleToggle = (value, label) => {
    if (selectedValues.includes(value)) {
      setSelectedValues(prev => prev.filter(v => v !== value));
      setSelectedLabels(prev => prev.filter(l => l !== label));
    } else {
      setSelectedValues(prev => [...prev, value]);
      setSelectedLabels(prev => [...prev, label]);
    }
  };

  const handleConfirm = () => {
    if (selectedValues.length > 0) {
      onSelect(selectedValues, selectedLabels);
    }
  };

  return (
    <div className="space-y-3">
      {options.map((option, index) => (
        <button
          key={option.value}
          onClick={() => handleToggle(option.value, option.label)}
          className={`w-full text-left px-6 py-4 border rounded-2xl transition-all duration-300 shadow-md hover:shadow-lg transform hover:scale-[1.02] group button-hover ${
            selectedValues.includes(option.value)
              ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-blue-300 text-blue-800 shadow-lg'
              : 'bg-white hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 border-gray-200 hover:border-blue-300'
          }`}
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          <div className="flex items-center space-x-3">
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
              selectedValues.includes(option.value)
                ? 'border-blue-500 bg-blue-500'
                : 'border-gray-300 group-hover:border-blue-500'
            }`}>
              {selectedValues.includes(option.value) && (
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <span className={`font-medium transition-colors ${
              selectedValues.includes(option.value)
                ? 'text-blue-800'
                : 'text-gray-700 group-hover:text-blue-700'
            }`}>
              {option.label}
            </span>
          </div>
        </button>
      ))}
      
      {selectedValues.length > 0 && (
        <div className="mt-6 animate-slide-up">
          <button
            onClick={handleConfirm}
            className="w-full px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-2xl hover:from-blue-600 hover:to-purple-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-[1.02] font-semibold text-lg"
          >
            {currentStep === onboardingSteps.length - 1
              ? `Continue with ${selectedValues.length} selection${selectedValues.length > 1 ? 's' : ''} ✨`
              : `Next with ${selectedValues.length} selection${selectedValues.length > 1 ? 's' : ''} →`}
          </button>
        </div>
      )}
    </div>
  );
};

export default OnboardingFlow;
