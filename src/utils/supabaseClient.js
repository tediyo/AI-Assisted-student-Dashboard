import { createClient } from '@supabase/supabase-js';

let cachedClient = null;

export function getSupabaseClient() {
  if (cachedClient) return cachedClient;

  const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
  const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('❌ Supabase environment variables missing!');
    console.error('Please create a .env.local file with:');
    console.error('REACT_APP_SUPABASE_URL=https://your-project-id.supabase.co');
    console.error('REACT_APP_SUPABASE_ANON_KEY=your-anon-key-here');
    console.error('Then restart your development server.');
    throw new Error('Supabase configuration missing. Check console for details.');
  }

  // Validate URL format
  if (!supabaseUrl.includes('supabase.co')) {
    console.error('❌ Invalid Supabase URL format. Should be: https://your-project-id.supabase.co');
    throw new Error('Invalid Supabase URL format');
  }

  // Validate key format (support both old and new formats)
  if (!supabaseAnonKey.startsWith('eyJ') && !supabaseAnonKey.startsWith('sb_publishable_')) {
    console.error('❌ Invalid Supabase anon key format. Should start with "eyJ" or "sb_publishable_"');
    throw new Error('Invalid Supabase anon key format');
  }

  console.log('✅ Supabase client initialized successfully');
  console.log('🔗 URL:', supabaseUrl);
  console.log('🔑 Key type:', supabaseAnonKey.startsWith('eyJ') ? 'Traditional' : 'New format');
  
  cachedClient = createClient(supabaseUrl, supabaseAnonKey);
  return cachedClient;
}

export default getSupabaseClient;


