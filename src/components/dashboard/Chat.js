import React, { useState, useEffect, useRef } from 'react';
import socketService from '../../services/socketService';

const Chat = () => {
  const [selectedContact, setSelectedContact] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [contacts, setContacts] = useState([]);
  const [userMessages, setUserMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);
  const autoRefreshIntervalRef = useRef(null);

  // Helper function to get initials from contact name
  const getContactInitials = (contactName) => {
    if (!contactName) return 'SC';
    const words = contactName.trim().split(' ');
    if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    }
    return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
  };

  // Helper function to generate gradient colors based on contact name
  const getAvatarGradient = (contactName) => {
    if (!contactName) return 'from-gray-400 to-gray-500';
    
    const gradients = [
      'from-blue-400 to-blue-600',
      'from-purple-400 to-purple-600', 
      'from-pink-400 to-pink-600',
      'from-indigo-400 to-indigo-600',
      'from-green-400 to-green-600',
      'from-yellow-400 to-yellow-600',
      'from-red-400 to-red-600',
      'from-teal-400 to-teal-600',
      'from-orange-400 to-orange-600',
      'from-cyan-400 to-cyan-600'
    ];
    
    // Use contact name to determine which gradient to use
    const hash = contactName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return gradients[hash % gradients.length];
  };

  useEffect(() => {
    fetchUserMessages();
    
    // Get user data and connect to Socket.IO
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    const userId = userData._id || userData.id;
    
    if (userId) {
      // Connect to Socket.IO
      socketService.connect(userId);
      
      // Listen for new replies
      socketService.onNewReply((replyData) => {
        console.log('📨 Received new reply:', replyData);
        handleNewReply(replyData);
      });
    }

    // Start auto-refresh when chat is active
    startAutoRefresh();

    // Cleanup on unmount
    return () => {
      socketService.offNewReply();
      stopAutoRefresh();
      // Don't disconnect here as other components might be using it
    };
  }, []);

  const fetchUserMessages = async (silent = false) => {
    try {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      
      if (!userData._id && !userData.id) {
        if (!silent) setLoading(false);
        return;
      }

      const response = await fetch(`${process.env.REACT_APP_backendServer_PRODUCTION || 'https://endpoints-tunnel.vercel.app'}/api/messages/user/${userData._id || userData.id}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const result = await response.json();
      if (!silent) console.log('Messages API Response:', result);

      if (result.success) {
        // The backend returns data as an array directly, not data.messages
        const messages = result.data || [];
        console.log('Processing messages:', messages);
        setUserMessages(messages);
        
        // Convert messages to contact format
        const contactsMap = new Map();
        
        messages.forEach(message => {
          const contactKey = `${message.schoolId}_${message.programId || 'general'}`;
          
          if (!contactsMap.has(contactKey)) {
            contactsMap.set(contactKey, {
              id: contactKey,
              name: message.schoolName || message.schoolId,
              programTitle: message.programTitle || 'General Inquiry',
              schoolId: message.schoolId,
              programId: message.programId,
              lastMessage: message.message,
              timestamp: formatTimestamp(message.timestamp || message.createdAt),
              unread: message.status === 'unread' ? 1 : 0,
              messages: [],
              allMessageTimestamps: [] // Track all timestamps for proper ordering
            });
          }
          
          const contact = contactsMap.get(contactKey);
          
          // Create message object with proper timestamp
          const messageTimestamp = new Date(message.timestamp || message.createdAt);
          const originalMessage = {
            id: message._id,
            text: message.message,
            sender: message.isFromStudent ? 'me' : 'other',
            timestamp: formatMessageTime(message.timestamp || message.createdAt),
            fullTimestamp: messageTimestamp,
            messageType: message.messageType,
            status: message.status,
            reply: message.reply
          };
          
          contact.messages.push(originalMessage);
          contact.allMessageTimestamps.push(messageTimestamp);
          
          // If there's a reply, add it as a separate message with proper timestamp
          if (message.reply && message.reply.trim()) {
            // Use replyTimestamp if available, otherwise use message timestamp + 1 minute
            const replyTimestamp = message.replyTimestamp ? 
              new Date(message.replyTimestamp) : 
              new Date(messageTimestamp.getTime() + 60000); // Add 1 minute
              
            const replyMessage = {
              id: message._id + '_reply',
              text: message.reply,
              sender: 'other',
              timestamp: formatMessageTime(replyTimestamp),
              fullTimestamp: replyTimestamp,
              messageType: 'reply',
              status: 'sent'
            };
            
            contact.messages.push(replyMessage);
            contact.allMessageTimestamps.push(replyTimestamp);
          }
          
          // Update last message with most recent timestamp
          const latestTimestamp = Math.max(...contact.allMessageTimestamps.map(t => t.getTime()));
          const latestMessage = contact.messages.find(m => m.fullTimestamp.getTime() === latestTimestamp);
          
          if (latestMessage) {
            contact.lastMessage = latestMessage.text;
            contact.timestamp = formatTimestamp(latestTimestamp);
            contact.lastMessageDate = new Date(latestTimestamp).toISOString();
          }
        });

        const contactsList = Array.from(contactsMap.values());
        
        // Sort messages within each contact chronologically by full timestamp
        contactsList.forEach(contact => {
          contact.messages.sort((a, b) => a.fullTimestamp - b.fullTimestamp);
          
          // Clean up - remove the helper array
          delete contact.allMessageTimestamps;
        });
        
        console.log('Generated contacts list:', contactsList);
        
        // Sort contacts by most recent message
        contactsList.sort((a, b) => new Date(b.lastMessageDate || 0) - new Date(a.lastMessageDate || 0));
        
        setContacts(contactsList);
        
        // Don't select any contact by default - show "Select a conversation"
        if (!silent) console.log('Contacts loaded:', contactsList.length);
      } else {
        if (!silent) console.log('API response not successful:', result);
      }
      
      // Update selected contact's messages if they're currently viewing a chat
      if (selectedContact) {
        updateSelectedContactMessages();
      }
    } catch (error) {
      if (!silent) console.error('Error fetching user messages:', error);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Update the currently selected contact's messages in real-time
  const updateSelectedContactMessages = () => {
    if (!selectedContact) return;
    
    // Update contacts list first
    setContacts(currentContacts => {
      const updatedContact = currentContacts.find(c => c.id === selectedContact.id);
      if (updatedContact) {
        // Immediately update the selected contact to trigger re-render
        setTimeout(() => setSelectedContact({...updatedContact}), 0);
      }
      return currentContacts;
    });
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
  };

  const formatMessageTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Handle new real-time replies
  const handleNewReply = (replyData) => {
    const contactKey = `${replyData.schoolId}_${replyData.programId || 'general'}`;
    
    // Update contacts list
    setContacts(prevContacts => {
      return prevContacts.map(contact => {
        if (contact.id === contactKey) {
          const replyTimestamp = new Date(replyData.replyTimestamp);
          const replyMessage = {
            id: replyData.messageId + '_reply_realtime',
            text: replyData.reply,
            sender: 'other',
            timestamp: formatMessageTime(replyTimestamp),
            fullTimestamp: replyTimestamp,
            messageType: 'reply',
            status: 'sent'
          };

          const updatedMessages = [...contact.messages, replyMessage].sort((a, b) => 
            a.fullTimestamp - b.fullTimestamp
          );

          return {
            ...contact,
            messages: updatedMessages,
            lastMessage: replyData.reply,
            timestamp: 'Just now',
            lastMessageDate: replyTimestamp.toISOString()
          };
        }
        return contact;
      });
    });

    // Update selected contact if it matches
    setSelectedContact(prevSelected => {
      if (prevSelected && prevSelected.id === contactKey) {
        const replyTimestamp = new Date(replyData.replyTimestamp);
        const replyMessage = {
          id: replyData.messageId + '_reply_realtime',
          text: replyData.reply,
          sender: 'other',
          timestamp: formatMessageTime(replyTimestamp),
          fullTimestamp: replyTimestamp,
          messageType: 'reply',
          status: 'sent'
        };

        const updatedMessages = [...prevSelected.messages, replyMessage].sort((a, b) => 
          a.fullTimestamp - b.fullTimestamp
        );

        return {
          ...prevSelected,
          messages: updatedMessages,
          lastMessage: replyData.reply,
          timestamp: 'Just now',
          lastMessageDate: replyTimestamp.toISOString()
        };
      }
      return prevSelected;
    });
  };

  // Auto-refresh functions for background updates
  const startAutoRefresh = () => {
    // Clear any existing interval
    if (autoRefreshIntervalRef.current) {
      clearInterval(autoRefreshIntervalRef.current);
    }
    
    // Start new interval - silent refresh every 1 second
    autoRefreshIntervalRef.current = setInterval(() => {
      fetchUserMessages(true); // Pass silent flag
    }, 1000);
  };

  const stopAutoRefresh = () => {
    if (autoRefreshIntervalRef.current) {
      clearInterval(autoRefreshIntervalRef.current);
      autoRefreshIntervalRef.current = null;
    }
  };

  // Filter contacts based on search query
  const filteredContacts = contacts.filter(contact =>
    contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    contact.programTitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Generate avatar initials
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Generate avatar color based on name
  const getAvatarColor = (name) => {
    const colors = [
      'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-pink-500',
      'bg-indigo-500', 'bg-yellow-500', 'bg-red-500', 'bg-teal-500'
    ];
    const index = name.length % colors.length;
    return colors[index];
  };

  // Send message
  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact) return;

    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    
    // Create optimistic message immediately
    const messageTimestamp = new Date();
    const tempMessage = newMessage;
    const optimisticMessage = {
      id: `temp_${Date.now()}`,
      text: tempMessage,
      sender: 'me',
      timestamp: formatMessageTime(messageTimestamp),
      fullTimestamp: messageTimestamp,
      status: 'sending',
      isOptimistic: true
    };

    // Add optimistic message immediately to UI
    setSelectedContact(prevContact => {
      const updatedMessages = [...prevContact.messages, optimisticMessage].sort((a, b) => 
        a.fullTimestamp - b.fullTimestamp
      );
      
      return {
        ...prevContact,
        messages: updatedMessages,
        lastMessage: optimisticMessage.text,
        timestamp: 'Just now',
        lastMessageDate: messageTimestamp.toISOString()
      };
    });

    // Clear input immediately  
    const originalMessage = newMessage;
    setNewMessage('');
    
    try {
      // Send message to backend
      const response = await fetch(`${process.env.REACT_APP_backendServer_PRODUCTION || 'https://endpoints-tunnel.vercel.app'}/api/messages/send-student-message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: userData._id || userData.id,
          userName: userData.firstName + ' ' + userData.lastName,
          userEmail: userData.email,
          schoolId: selectedContact.schoolId,
          schoolName: selectedContact.name,
          programId: selectedContact.programId,
          programTitle: selectedContact.programTitle,
          message: originalMessage,
          messageType: 'general'
        })
      });

      const result = await response.json();

      if (result.success) {
        // Replace optimistic message with real message
        const message = {
          id: result.data._id || Date.now(),
          text: originalMessage,
          sender: 'me',
          timestamp: formatMessageTime(messageTimestamp),
          fullTimestamp: messageTimestamp,
          status: 'sent'
        };

        // Update selected contact - replace optimistic message
        setSelectedContact(prevContact => {
          const updatedMessages = prevContact.messages
            .filter(msg => !msg.isOptimistic) // Remove optimistic message
            .concat(message) // Add real message
            .sort((a, b) => a.fullTimestamp - b.fullTimestamp);
          
          return {
            ...prevContact,
            messages: updatedMessages,
            lastMessage: message.text,
            timestamp: 'Just now',
            lastMessageDate: messageTimestamp.toISOString()
          };
        });

        // Update contacts list
        setContacts(prevContacts =>
          prevContacts.map(contact => {
            if (contact.id === selectedContact.id) {
              const updatedMessages = contact.messages
                .filter(msg => !msg.isOptimistic)
                .concat(message)
                .sort((a, b) => a.fullTimestamp - b.fullTimestamp);
              
              return {
                ...contact,
                messages: updatedMessages,
                lastMessage: message.text,
                timestamp: 'Just now',
                lastMessageDate: messageTimestamp.toISOString()
              };
            }
            return contact;
          })
        );
        
        // Scroll to bottom after sending message
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } else {
        alert('Failed to send message: ' + result.message);
        // Remove optimistic message on error
        setSelectedContact(prevContact => ({
          ...prevContact,
          messages: prevContact.messages.filter(msg => !msg.isOptimistic)
        }));
      }
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
      // Remove optimistic message on error
      setSelectedContact(prevContact => ({
        ...prevContact,
        messages: prevContact.messages.filter(msg => !msg.isOptimistic)
      }));
    }
  };

  // Scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedContact?.messages]);

  return (
    <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 flex">
      {/* Contacts Sidebar */}
      <div className="w-80 bg-white/20 backdrop-blur-md border-r border-gray-200/50 shadow-lg flex flex-col">
        {/* Search Header */}
        <div className="p-3">
          <div className="relative">
            <input
              type="text"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200/50 rounded-full focus:outline-none focus:border-gray-300/70 transition-colors text-sm bg-white/30 backdrop-blur-sm shadow-sm"
            />
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Contacts List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
              <p className="text-sm text-gray-600 mt-2">Loading messages...</p>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-4 text-center">
              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <p className="text-sm text-gray-600">No messages yet</p>
              <p className="text-xs text-gray-500 mt-1">Send messages to schools about programs to start conversations</p>
            </div>
          ) : (
            filteredContacts.map((contact, index) => (
              <div key={contact.id}>
                <div
                  onClick={() => setSelectedContact(contact)}
                  className={`p-2.5 cursor-pointer transition-colors hover:bg-white/20 rounded-lg mx-2 my-1 ${
                    selectedContact?.id === contact.id ? 'bg-white/30' : ''
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    {/* User Avatar */}
                    <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarGradient(contact.name)} flex items-center justify-center shadow-md`}>
                      <span className="text-xs font-bold text-white">
                        {getContactInitials(contact.name)}
                      </span>
                    </div>

                    {/* Contact Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900 truncate">
                          {contact.name}
                        </h3>
                        <span className="text-xs text-gray-500 ml-2">
                          {contact.timestamp}
                        </span>
                      </div>
                      {/* Program Title */}
                      <p className="text-xs text-blue-600 truncate mb-1">
                        {contact.programTitle}
                      </p>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-600 truncate">
                          {contact.lastMessage}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Thin separator line */}
                {index < filteredContacts.length - 1 && (
                  <hr className="border-0 h-0.5 bg-gray-200/50 mx-4 my-1" />
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 flex flex-col">
        {selectedContact ? (
          <>
            {/* Chat Header */}
            <div className="p-3 mx-3 mt-3 bg-white/20 backdrop-blur-md rounded-xl">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${getAvatarGradient(selectedContact.name)} flex items-center justify-center shadow-md`}>
                  <span className="text-xs font-bold text-white">
                    {getContactInitials(selectedContact.name)}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {selectedContact.name}
                    </h2>
                    {/* View Program Button */}
                    <button
                      onClick={() => {
                        // Navigate to program details page
                        window.location.href = `/dashboard/education/program/${selectedContact.programId}`;
                      }}
                      className="flex items-center gap-1 px-2 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 rounded-full transition-colors text-xs font-medium"
                    >
                      <span>View program</span>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                  <p className="text-sm text-blue-600">
                    {selectedContact.programTitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {selectedContact.messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender === 'me' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl ${
                    message.sender === 'me'
                      ? 'bg-blue-500 text-white rounded-br-md'
                      : 'bg-white/20 backdrop-blur-sm text-gray-900 rounded-bl-md shadow-sm'
                  }`}>
                    <p className="text-sm">{message.text}</p>
                    <p className={`text-xs mt-1 ${
                      message.sender === 'me' ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      {message.timestamp}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-3">
              <form onSubmit={sendMessage}>
                <div className="relative w-full max-w-lg mx-auto">
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your message..."
                    className="w-full px-4 py-2.5 pr-12 border border-gray-200 focus:outline-none focus:border-gray-900 transition-all duration-200 text-sm bg-white resize-none overflow-hidden"
                    rows="1"
                    style={{ 
                      minHeight: '40px', 
                      maxHeight: '120px', 
                      borderRadius: '20px' 
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage(e);
                      }
                    }}
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="absolute right-1 top-1/2 -translate-y-1/2 -mt-0.5 w-8 h-8 bg-gray-900 text-white rounded-full flex items-center justify-center hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center bg-white/20 backdrop-blur-md rounded-xl p-8 mx-4 border border-gray-200/30">
              <div className="w-16 h-16 bg-white/30 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-200/20">
                <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Select a conversation</h3>
              <p className="text-gray-600">Choose a contact to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;