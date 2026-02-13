import React, { useState } from 'react';
import { signUpWithEmail, signInWithEmail } from '../utils/supabaseAuth';

const TestSignup = () => {
  const [email, setEmail] = useState('test@example.com');
  const [password, setPassword] = useState('TestPassword123');
  const [firstName, setFirstName] = useState('Test');
  const [lastName, setLastName] = useState('User');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSignup = async () => {
    setIsLoading(true);
    setMessage('');
    
    try {
      const result = await signUpWithEmail(email, password, {
        firstName,
        lastName
      });
      
      if (result.user) {
        setMessage('✅ Signup successful! Check your email for confirmation.');
      } else {
        setMessage('⚠️ Signup completed but no user returned. Check your email for confirmation.');
      }
    } catch (error) {
      setMessage(`❌ Signup failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async () => {
    setIsLoading(true);
    setMessage('');
    
    try {
      const result = await signInWithEmail(email, password);
      
      if (result.user) {
        setMessage('✅ Login successful!');
      } else {
        setMessage('❌ Login failed: No user returned');
      }
    } catch (error) {
      setMessage(`❌ Login failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-md mx-auto bg-white rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4">Test Supabase Authentication</h2>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Email:</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border rounded-md"
            placeholder="test@example.com"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Password:</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border rounded-md"
            placeholder="TestPassword123"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-sm font-medium mb-1">First Name:</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Last Name:</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
            />
          </div>
        </div>
        
        <div className="flex space-x-2">
          <button
            onClick={handleSignup}
            disabled={isLoading}
            className="flex-1 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {isLoading ? 'Signing Up...' : 'Sign Up'}
          </button>
          
          <button
            onClick={handleLogin}
            disabled={isLoading}
            className="flex-1 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
          >
            {isLoading ? 'Logging In...' : 'Log In'}
          </button>
        </div>
        
        {message && (
          <div className={`p-3 rounded-md text-sm ${
            message.includes('✅') ? 'bg-green-100 text-green-700' :
            message.includes('❌') ? 'bg-red-100 text-red-700' :
            'bg-yellow-100 text-yellow-700'
          }`}>
            {message}
          </div>
        )}
      </div>
    </div>
  );
};

export default TestSignup;


