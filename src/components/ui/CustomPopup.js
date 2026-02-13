import React from 'react';

const CustomPopup = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  type = 'info', // 'info', 'warning', 'error', 'success', 'confirm'
  confirmText = 'OK',
  cancelText = 'Cancel',
  showCancel = false 
}) => {
  if (!isOpen) return null;

  const getIconAndColors = () => {
    switch (type) {
      case 'warning':
        return {
          icon: '⚠️',
          iconBg: 'bg-yellow-50',
          titleColor: 'text-yellow-800'
        };
      case 'error':
        return {
          icon: '❌',
          iconBg: 'bg-red-50',
          titleColor: 'text-red-700'
        };
      case 'success':
        return {
          icon: '✅',
          iconBg: 'bg-green-50',
          titleColor: 'text-green-700'
        };
      case 'confirm':
        return {
          icon: '❓',
          iconBg: 'bg-blue-50',
          titleColor: 'text-blue-700'
        };
      default:
        return {
          icon: 'ℹ️',
          iconBg: 'bg-gray-50',
          titleColor: 'text-gray-700'
        };
    }
  };

  const { icon, iconBg, titleColor } = getIconAndColors();

  return (
    <>
      {/* Backdrop with smooth fade */}
      <div 
        className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 transition-all duration-300 ease-out"
        onClick={onClose}
      />
      
      {/* Popup container with slide and scale animation */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div 
          className="bg-white/20 backdrop-blur-md rounded-2xl shadow-xl max-w-sm w-full mx-4 pointer-events-auto transform transition-all duration-300 ease-out animate-popup"
          style={{
            animation: 'popup-enter 0.3s ease-out forwards'
          }}
        >
          {/* Header */}
          <div className="flex items-center p-4 pb-2">
            <div className={`${iconBg} rounded-full p-2 mr-3`}>
              <span className="text-lg">{icon}</span>
            </div>
            <h3 className={`text-base font-medium ${titleColor}`}>
              {title}
            </h3>
          </div>

          {/* Message */}
          <div className="px-4 pb-4">
            <p className="text-gray-600 text-sm leading-relaxed">
              {message}
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-2 p-4 pt-0">
            {showCancel && (
              <button
                onClick={onClose}
                className="flex-1 px-4 py-2 text-gray-600 bg-white/30 hover:bg-white/50 rounded-full transition-all duration-200 text-sm font-medium backdrop-blur-sm"
              >
                {cancelText}
              </button>
            )}
            <button
              onClick={onConfirm || onClose}
              className={`${showCancel ? 'flex-1' : 'w-full'} px-4 py-2 text-white rounded-full transition-all duration-200 text-sm font-medium ${
                type === 'error' ? 'bg-red-600 hover:bg-red-700' :
                type === 'warning' ? 'bg-yellow-600 hover:bg-yellow-700' :
                type === 'success' ? 'bg-green-600 hover:bg-green-700' :
                'bg-gray-900 hover:bg-gray-800'
              }`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>

      {/* Add keyframes for smooth popup animation */}
      <style jsx>{`
        @keyframes popup-enter {
          from {
            opacity: 0;
            transform: scale(0.9) translateY(-10px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
      `}</style>
    </>
  );
};

export default CustomPopup;