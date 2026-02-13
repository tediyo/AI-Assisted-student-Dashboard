import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const Settings = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState({
    firstName: '',
    lastName: '',
    email: ''
  });
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    // Get user data from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser({
        firstName: parsedUser.firstName || '',
        lastName: parsedUser.lastName || '',
        email: parsedUser.email || ''
      });
    }
  }, []);

  const handleUserChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value
    });
  };

  const handleUserUpdate = (e) => {
    e.preventDefault();
    // TODO: Implement user update functionality
    console.log('Update user:', user);
    setIsEditing(false);
  };

  const handleChangePassword = () => {
    navigate('/change-password');
  };

  return (
    <div className="h-full bg-gradient-to-br from-orange-50 to-blue-50 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="grid md:grid-cols-2 gap-6">
          {/* User Information */}
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Personal Information</h2>
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="px-3 py-1.5 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors text-sm"
              >
                {isEditing ? 'Cancel' : 'Edit'}
              </button>
            </div>
            
            {isEditing ? (
              <form onSubmit={handleUserUpdate} className="space-y-3">
                <div>
                  <input
                    type="text"
                    name="firstName"
                    value={user.firstName}
                    onChange={handleUserChange}
                    placeholder="First name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm"
                  />
                </div>
                
                <div>
                  <input
                    type="text"
                    name="lastName"
                    value={user.lastName}
                    onChange={handleUserChange}
                    placeholder="Last name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-full focus:outline-none focus:border-gray-900 transition-colors text-sm"
                  />
                </div>
                
                <div>
                  <input
                    type="email"
                    name="email"
                    value={user.email}
                    readOnly
                    placeholder="Email address"
                    className="w-full px-3 py-2 border border-gray-300 rounded-full bg-gray-100 cursor-not-allowed transition-colors text-sm"
                  />
                </div>
                
                <button
                  type="submit"
                  className="w-full py-2 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors font-medium text-sm"
                >
                  Update Information
                </button>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="py-2 px-3 bg-white/30 rounded-full">
                  <div className="text-xs text-gray-500 mb-1">First Name</div>
                  <div className="text-gray-900 font-medium text-sm">{user.firstName || 'Not provided'}</div>
                </div>
                
                <div className="py-2 px-3 bg-white/30 rounded-full">
                  <div className="text-xs text-gray-500 mb-1">Last Name</div>
                  <div className="text-gray-900 font-medium text-sm">{user.lastName || 'Not provided'}</div>
                </div>
                
                <div className="py-2 px-3 bg-white/30 rounded-full">
                  <div className="text-xs text-gray-500 mb-1">Email</div>
                  <div className="text-gray-900 font-medium text-sm">{user.email || 'Not provided'}</div>
                </div>
              </div>
            )}
          </div>

          {/* Password Update */}
          <div className="bg-white/20 backdrop-blur-md rounded-2xl p-4">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Security</h2>
            
            <div className="space-y-4">
              <div className="py-3 px-4 bg-white/30 rounded-full">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-gray-900 font-medium text-sm">Password</div>
                    <div className="text-xs text-gray-500">Last updated: Recently</div>
                  </div>
                  <button
                    onClick={handleChangePassword}
                    className="px-4 py-2 bg-gray-900 text-white rounded-full hover:bg-gray-800 transition-colors font-medium text-sm"
                  >
                    Change Password
                  </button>
                </div>
              </div>
              
              <div className="py-3 px-4 bg-white/30 rounded-full">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-gray-900 font-medium text-sm">Two-Factor Authentication</div>
                    <div className="text-xs text-gray-500">Add an extra layer of security</div>
                  </div>
                  <button className="px-4 py-2 bg-gray-200 text-gray-700 rounded-full hover:bg-gray-300 transition-colors font-medium text-sm">
                    Enable
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Account Actions */}
        <div className="mt-6 bg-white/20 backdrop-blur-md rounded-2xl p-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Account Actions</h2>
          
          <div className="flex gap-3">
            <button className="flex-1 py-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors font-medium text-sm">
              Delete Account
            </button>
            
            <button className="flex-1 py-2 bg-gray-200 text-gray-700 rounded-full hover:bg-gray-300 transition-colors font-medium text-sm">
              Export Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
