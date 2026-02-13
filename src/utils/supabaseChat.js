import { getSupabaseClient } from './supabaseClient';

// Chat conversation management functions
export const createNewChat = async (userId, title = null) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('chat_conversations')
      .insert([
        {
          user_id: userId,
          title: title || 'New Chat',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error creating new chat:', error);
    return { success: false, error: error.message };
  }
};

export const fetchUserChats = async (userId) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('chat_conversations')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching user chats:', error);
    return { success: false, error: error.message };
  }
};

export const updateChatTitle = async (chatId, title) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('chat_conversations')
      .update({ 
        title: title,
        updated_at: new Date().toISOString()
      })
      .eq('id', chatId)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error updating chat title:', error);
    return { success: false, error: error.message };
  }
};

export const deleteChat = async (chatId) => {
  try {
    const supabase = getSupabaseClient();
    
    // First delete all messages in the chat
    const { error: messagesError } = await supabase
      .from('chat_messages')
      .delete()
      .eq('conversation_id', chatId);

    if (messagesError) throw messagesError;

    // Then delete the conversation
    const { error: conversationError } = await supabase
      .from('chat_conversations')
      .delete()
      .eq('id', chatId);

    if (conversationError) throw conversationError;
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting chat:', error);
    return { success: false, error: error.message };
  }
};

// Chat messages management functions
export const saveChatMessage = async (conversationId, role, content, userId) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('chat_messages')
      .insert([
        {
          conversation_id: conversationId,
          role: role, // 'user' or 'assistant'
          content: content,
          user_id: userId,
          created_at: new Date().toISOString()
        }
      ])
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error saving chat message:', error);
    return { success: false, error: error.message };
  }
};

export const fetchChatMessages = async (conversationId) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching chat messages:', error);
    return { success: false, error: error.message };
  }
};

export const updateChatLastActivity = async (conversationId) => {
  try {
    const supabase = getSupabaseClient();
    
    const { error } = await supabase
      .from('chat_conversations')
      .update({ 
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error updating chat activity:', error);
    return { success: false, error: error.message };
  }
};

// Generate chat title from first user message
export const generateChatTitle = (firstMessage) => {
  if (!firstMessage || firstMessage.length < 10) {
    return 'New Chat';
  }
  
  // Take first 50 characters and add ellipsis if longer
  const title = firstMessage.length > 50 
    ? firstMessage.substring(0, 50) + '...'
    : firstMessage;
    
  return title;
};
