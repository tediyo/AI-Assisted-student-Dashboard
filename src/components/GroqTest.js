import React, { useState } from 'react';
import { groqApi } from '../utils/groqClient';

const GroqTest = () => {
  const [testMessage, setTestMessage] = useState('Hello, are you working?');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const testGroqConnection = async () => {
    setLoading(true);
    setStatus('Testing Groq connection...');
    
    try {
      const result = await groqApi.checkHealth();
      if (result.success) {
        setStatus('✅ Groq is connected and working!');
        setResponse(result.response || 'Health check passed');
      } else {
        setStatus('❌ Groq connection failed');
        setResponse(result.error || 'Unknown error');
      }
    } catch (error) {
      setStatus('❌ Error testing Groq');
      setResponse(error.message);
    } finally {
      setLoading(false);
    }
  };

  const testGroqChat = async () => {
    setLoading(true);
    setStatus('Testing Groq chat...');
    
    try {
      const result = await groqApi.sendChatMessage(
        testMessage,
        [],
        'You are a helpful assistant. Respond briefly and clearly.',
        'test-user'
      );
      
      if (result.success) {
        setStatus('✅ Groq chat test successful!');
        setResponse(result.data.message);
      } else {
        setStatus('❌ Groq chat failed');
        setResponse(result.error || 'Unknown error');
      }
    } catch (error) {
      setStatus('❌ Error testing Groq chat');
      setResponse(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Groq Integration Test</h2>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Test Message:
          </label>
          <input
            type="text"
            value={testMessage}
            onChange={(e) => setTestMessage(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter a test message..."
          />
        </div>

        <div className="flex space-x-4">
          <button
            onClick={testGroqConnection}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Testing...' : 'Test Connection'}
          </button>
          
          <button
            onClick={testGroqChat}
            disabled={loading}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {loading ? 'Testing...' : 'Test Chat'}
          </button>
        </div>

        {status && (
          <div className={`p-3 rounded-md ${
            status.includes('✅') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
          }`}>
            {status}
          </div>
        )}

        {response && (
          <div className="p-4 bg-gray-50 rounded-md">
            <h3 className="font-medium text-gray-700 mb-2">Response:</h3>
            <p className="text-gray-600 whitespace-pre-wrap">{response}</p>
          </div>
        )}
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded-md">
        <h3 className="font-medium text-blue-800 mb-2">Model Information:</h3>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Model: Llama 3.1 8B Instant 128k</li>
          <li>• Speed: 840 TPS (Tokens Per Second)</li>
          <li>• Input Price: $0.05 per 1M tokens</li>
          <li>• Output Price: $0.08 per 1M tokens</li>
          <li>• Context Window: 128k tokens</li>
        </ul>
      </div>
    </div>
  );
};

export default GroqTest;
