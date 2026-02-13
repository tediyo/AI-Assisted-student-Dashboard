import getSupabaseClient from './supabaseClient';

// Table names (create these in Supabase): goal_graphs and goal_saved_paths

export async function upsertGraph(userId, nodes, edges) {
  if (!userId) throw new Error('Missing userId');
  const supabase = getSupabaseClient();
  const payload = { user_id: userId, nodes, edges, updated_at: new Date().toISOString() };
  const { data, error } = await supabase
    .from('goal_graphs')
    .upsert(payload, { onConflict: 'user_id' })
    .select();
  if (error) throw error;
  return { success: true, data };
}

export async function fetchGraph(userId) {
  if (!userId) throw new Error('Missing userId');
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('goal_graphs')
    .select('nodes, edges')
    .eq('user_id', userId)
    .single();
  if (error && error.code !== 'PGRST116') throw error; // not found ok
  return data || { nodes: [], edges: [] };
}

export async function createSavedPath(userId, name, nodes, edges) {
  if (!userId) throw new Error('Missing userId');
  const supabase = getSupabaseClient();
  const payload = { user_id: userId, name, nodes, edges };
  const { data, error } = await supabase
    .from('goal_saved_paths')
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return { success: true, data };
}

export async function listSavedPaths(userId) {
  if (!userId) throw new Error('Missing userId');
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('goal_saved_paths')
    .select('id, name, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getSavedPath(userId, id) {
  if (!userId) throw new Error('Missing userId');
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('goal_saved_paths')
    .select('id, name, nodes, edges, created_at')
    .eq('user_id', userId)
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function deleteSavedPath(userId, id) {
  if (!userId) throw new Error('Missing userId');
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('goal_saved_paths')
    .delete()
    .eq('user_id', userId)
    .eq('id', id);
  if (error) throw error;
  return { success: true };
}

export default {
  upsertGraph,
  fetchGraph,
  createSavedPath,
  listSavedPaths,
  getSavedPath,
  deleteSavedPath,
};


