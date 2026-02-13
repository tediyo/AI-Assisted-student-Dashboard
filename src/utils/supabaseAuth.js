import getSupabaseClient from './supabaseClient';

export async function signUpWithEmail(email, password, metadata = {}) {
  const supabase = getSupabaseClient();
  
  // Use signUp with email/password only (no anonymous auth)
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { 
      data: metadata,
      emailRedirectTo: `${window.location.origin}/activate_account`
    }
  });
  
  if (error) {
    // Handle specific error cases
    if (error.message?.includes('anonymous_provider_disabled')) {
      throw new Error('Please use email/password authentication. Anonymous sign-ins are disabled.');
    }
    if (error.message?.includes('User already registered')) {
      throw new Error('An account with this email already exists. Please try logging in instead.');
    }
    throw error;
  }
  return data;
}

export async function signInWithEmail(email, password) {
  const supabase = getSupabaseClient();
  
  // Use signInWithPassword (no anonymous auth)
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) {
    // Handle specific error cases
    if (error.message?.includes('anonymous_provider_disabled')) {
      throw new Error('Please use email/password authentication. Anonymous sign-ins are disabled.');
    }
    if (error.message?.includes('Invalid login credentials')) {
      throw new Error('Invalid email or password. Please check your credentials and try again.');
    }
    if (error.message?.includes('Email not confirmed')) {
      throw new Error('Please check your email and click the confirmation link before signing in.');
    }
    throw error;
  }
  return data;
}

export async function signOut() {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  return { success: true };
}

export async function getSessionUser() {
  const supabase = getSupabaseClient();
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user || null;
}

export function onAuthStateChange(callback) {
  const supabase = getSupabaseClient();
  return supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user || null);
  });
}

export async function resendSignupConfirmation(email) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.resend({
    type: 'signup',
    email,
  });
  if (error) throw error;
  return data;
}

export default {
  signUpWithEmail,
  signInWithEmail,
  signOut,
  getSessionUser,
  onAuthStateChange,
  resendSignupConfirmation,
};


