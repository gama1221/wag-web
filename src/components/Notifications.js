import React from 'react';

const Notifications = ({ notifications, removeNotification }) => {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className="bg-white rounded-lg p-4 shadow-lg flex items-center gap-3 cursor-pointer pointer-events-auto animate-in slide-in-from-right-2 duration-300 hover:translate-x-[-4px] hover:shadow-xl border-l-4 border-blue-500 transition-all"
          onClick={() => removeNotification(notification.id)}
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
            {notification.sender.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-gray-900 mb-1">{notification.sender}</div>
            <div className="text-xs text-gray-600 truncate">{notification.content}</div>
          </div>
          <button
            className="bg-none border-none text-gray-400 text-xl cursor-pointer p-0 w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 hover:text-gray-700 transition-colors flex-shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              removeNotification(notification.id);
            }}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
};

export default Notifications;

