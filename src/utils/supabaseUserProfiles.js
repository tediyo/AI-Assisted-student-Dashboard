import { getSupabaseClient } from './supabaseClient';

// User profile management functions for Supabase

export const saveUserProfile = async (userId, profileData) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('user_profiles')
      .upsert({
        user_id: userId,
        name: profileData.name,
        age_group: profileData.ageGroup,
        current_situation: profileData.currentSituation,
        interests: profileData.interests,
        career_goals: profileData.careerGoals,
        education_level: profileData.educationLevel,
        education_goals: profileData.educationGoals,
        onboarding_completed: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error saving user profile:', error);
    return { success: false, error: error.message };
  }
};

export const getUserProfile = async (userId) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // not found is ok
    
    if (data) {
      // Convert database format to frontend format
      return {
        success: true,
        data: {
          name: data.name,
          ageGroup: data.age_group,
          currentSituation: data.current_situation,
          interests: data.interests || [],
          careerGoals: data.career_goals || [],
          educationLevel: data.education_level,
          educationGoals: data.education_goals,
          onboardingCompleted: data.onboarding_completed
        }
      };
    }
    
    return { success: true, data: null };
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return { success: false, error: error.message };
  }
};

export const updateUserProfile = async (userId, profileData) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('user_profiles')
      .update({
        name: profileData.name,
        age_group: profileData.ageGroup,
        current_situation: profileData.currentSituation,
        interests: profileData.interests,
        career_goals: profileData.careerGoals,
        education_level: profileData.educationLevel,
        education_goals: profileData.educationGoals,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (error) {
    console.error('Error updating user profile:', error);
    return { success: false, error: error.message };
  }
};

export const deleteUserProfile = async (userId) => {
  try {
    const supabase = getSupabaseClient();
    
    const { error } = await supabase
      .from('user_profiles')
      .delete()
      .eq('user_id', userId);

    if (error) throw error;
    return { success: true };
  } catch (error) {
    console.error('Error deleting user profile:', error);
    return { success: false, error: error.message };
  }
};

export const checkOnboardingStatus = async (userId) => {
  try {
    const supabase = getSupabaseClient();
    
    const { data, error } = await supabase
      .from('user_profiles')
      .select('onboarding_completed')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    
    return {
      success: true,
      data: {
        onboardingCompleted: data?.onboarding_completed || false
      }
    };
  } catch (error) {
    console.error('Error checking onboarding status:', error);
    return { success: false, error: error.message };
  }
};

export default {
  saveUserProfile,
  getUserProfile,
  updateUserProfile,
  deleteUserProfile,
  checkOnboardingStatus
};
