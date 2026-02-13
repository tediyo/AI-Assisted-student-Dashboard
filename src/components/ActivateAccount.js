import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const ActivateAccount = () => {
  const navigate = useNavigate();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const questions = [
    {
      question: "What is your primary career goal?",
      options: [
        "Find a new job in my field",
        "Switch to a different career",
        "Advance in my current role",
        "Start my own business"
      ]
    },
    {
      question: "How would you describe your current skill level?",
      options: [
        "Beginner - just starting out",
        "Intermediate - some experience",
        "Advanced - very experienced",
        "Expert - industry leader"
      ]
    },
    {
      question: "What type of learning do you prefer?",
      options: [
        "Self-paced online courses",
        "Structured classroom training",
        "Hands-on workshops",
        "Mentorship programs"
      ]
    },
    {
      question: "How much time can you dedicate to learning per week?",
      options: [
        "1-3 hours",
        "4-7 hours",
        "8-12 hours",
        "More than 12 hours"
      ]
    },
    {
      question: "What's your preferred learning schedule?",
      options: [
        "Weekdays only",
        "Weekends only",
        "Flexible timing",
        "Fixed schedule"
      ]
    },
    {
      question: "What motivates you most in your career?",
      options: [
        "Financial growth",
        "Personal fulfillment",
        "Helping others",
        "Innovation and creativity"
      ]
    }
  ];

  const handleOptionSelect = async (option) => {
    const newSelectedOptions = [...selectedOptions, option];
    setSelectedOptions(newSelectedOptions);

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      // Last question - submit activation data
      await submitActivationData(newSelectedOptions);
    }
  };

  const submitActivationData = async (options) => {
    setIsSubmitting(true);
    
    try {
      // Get user data from localStorage
      const userData = JSON.parse(localStorage.getItem('user'));
      
      if (!userData || !userData._id) {
        console.error('No user data found');
        navigate('/login');
        return;
      }

      // Submit to activation server
      const response = await api.updateActivation(userData._id, true, options);

      console.log('Activation update response:', response);

      // Check if activation was successful (handle both success wrapper and direct response)
      if (response.success || response.accountActivated) {
        // If we already have accountActivated: true in the response, go directly to assistant
        if (response.accountActivated) {
          console.log('Account already activated, redirecting to assistant...');
          navigate('/dashboard/assistant');
          return;
        }

        // Otherwise verify activation status
        const verifyResponse = await api.checkActivation(userData._id);
        console.log('Activation verification response:', verifyResponse);

        if (verifyResponse.accountActivated || verifyResponse.success) {
          // Successfully activated, go to assistant
          console.log('Redirecting to assistant...');
          navigate('/dashboard/assistant');
        } else {
          // Something went wrong, try again
          console.error('Activation verification failed');
          navigate('/activate_account');
        }
      } else {
        console.error('Activation submission failed:', response.message || response.error);
        navigate('/activate_account');
      }
    } catch (error) {
      console.error('Error during activation:', error);
      navigate('/activate_account');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    } else {
      navigate('/login');
    }
  };

  const getSlideTransform = () => {
    return {
      transform: `translateX(-${currentQuestion * 100}%)`,
      transition: 'transform 0.3s ease-in-out'
    };
  };

  return (
    <div className="h-screen overflow-hidden relative">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-blue-50 to-purple-50 animate-gradient-x"></div>
      
      {/* Logo */}
      <div className="absolute top-4 left-4 z-10">
        <h1 className="font-bold text-gray-900 text-xl">Emmaus AI</h1>
      </div>

      {/* Question Container */}
      <div className="h-full flex items-center justify-center px-4 relative z-10">
        <div className="w-full max-w-md relative">
          {/* Back Button - Top of the card - Only show after first question */}
          {currentQuestion > 0 && (
            <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 z-20">
              <button
                onClick={handleBack}
                className="flex items-center justify-center w-10 h-10 bg-white hover:bg-gray-50 transition-all duration-300 rounded-full shadow-sm border border-gray-200"
              >
                <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            </div>
          )}

          {/* Slide Container with fixed width */}
          <div className="overflow-hidden w-full">
            <div 
              className="flex transition-transform duration-300 ease-in-out"
              style={getSlideTransform()}
            >
              {questions.map((question, questionIndex) => (
                <div
                  key={questionIndex}
                  className="w-full flex-shrink-0"
                >
                  <div className="bg-white rounded-2xl p-6 shadow-sm">
                    <h2 className="text-lg font-medium text-gray-900 text-center mb-6">
                      {question.question}
                    </h2>
                    
                    <div className="space-y-3">
                      {question.options.map((option, optionIndex) => (
                        <button
                          key={optionIndex}
                          onClick={() => handleOptionSelect(option)}
                          disabled={isSubmitting}
                          className="w-full p-3 text-left bg-white border border-gray-200 rounded-full hover:border-gray-900 hover:bg-gray-50 transition-all duration-300 text-gray-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isSubmitting && currentQuestion === questions.length - 1 ? 'Activating...' : option}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Progress Indicators - Under the card */}
                  <div className="flex justify-center space-x-1 mt-5">
                    {questions.map((_, index) => (
                      <div
                        key={index}
                        className={`w-1.5 h-0.5 rounded-full transition-all duration-500 ease-in-out ${
                          index === currentQuestion ? 'bg-gray-900' : 'bg-gray-400'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* CSS for animated background */}
      <style jsx>{`
        @keyframes gradient-x {
          0% {
            background: linear-gradient(135deg, #fff7ed, #dbeafe);
          }
          25% {
            background: linear-gradient(135deg, #dbeafe, #faf5ff);
          }
          50% {
            background: linear-gradient(135deg, #faf5ff, #fff7ed);
          }
          75% {
            background: linear-gradient(135deg, #fff7ed, #dbeafe);
          }
          100% {
            background: linear-gradient(135deg, #dbeafe, #fff7ed);
          }
        }
        
        .animate-gradient-x {
          animation: gradient-x 15s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default ActivateAccount;
