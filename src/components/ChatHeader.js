import React from 'react';

const ChatHeader = ({ connected, username, onLogout }) => {
  return (
    <header className="flex items-center justify-between p-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md">
      <div className="flex items-center gap-3">
        <span className="font-semibold text-lg">💬 Wag Messenger</span>
        <span className="inline-flex items-center gap-1.5 text-xs opacity-90">
          <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-400 shadow-lg shadow-green-400/50" : "bg-orange-400"}`} />
          {connected ? "Online" : "Offline"}
        </span>
      </div>
      <div className="flex items-center gap-3 text-sm">
        <span className="font-medium">{username}</span>
        <button
          type="button"
          className="border-none bg-white/20 text-white text-xs cursor-pointer px-3 py-1.5 rounded-md hover:bg-white/30 transition-colors"
          onClick={onLogout}
        >
          Logout
        </button>
      </div>
    </header>
  );
};

export default ChatHeader;

