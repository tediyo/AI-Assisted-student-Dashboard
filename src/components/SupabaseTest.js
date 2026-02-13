import React, { useState, useEffect } from 'react';
import getSupabaseClient from '../utils/supabaseClient';

const SupabaseTest = () => {
  const [connectionStatus, setConnectionStatus] = useState('Testing...');
  const [error, setError] = useState(null);

  useEffect(() => {
    testConnection();
  }, []);

  const testConnection = async () => {
    try {
      const supabase = getSupabaseClient();
      
      // Test basic connection
      const { data, error } = await supabase.from('_supabase_migrations').select('*').limit(1);
      
      if (error) {
        // This is expected for migrations table, but means connection works
        if (error.code === 'PGRST116') {
          setConnectionStatus('✅ Connected successfully!');
          setError(null);
        } else {
          throw error;
        }
      } else {
        setConnectionStatus('✅ Connected successfully!');
        setError(null);
      }
    } catch (err) {
      setConnectionStatus('❌ Connection failed');
      setError(err.message);
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto bg-white rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4">Supabase Connection Test</h2>
      <div className="mb-4">
        <p className="font-medium">Status: {connectionStatus}</p>
        {error && (
          <div className="mt-2 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
            <p className="font-medium">Error:</p>
            <p className="text-sm">{error}</p>
          </div>
        )}
      </div>
      <button
        onClick={testConnection}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        Test Again
      </button>
    </div>
  );
};

export default SupabaseTest;


