import React from 'react';

const CallControls = ({
  callState,
  callWith,
  isCallInitiator,
  isMuted,
  callStartTime,
  isSecretChat,
  formatCallDuration,
  answerCall,
  rejectCall,
  endCall,
  toggleMute
}) => {
  // Incoming call screen
  if (callState === 'ringing') {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-3xl font-bold text-white shadow-xl animate-pulse">
                {callWith?.charAt(0).toUpperCase() || '?'}
              </div>
            </div>
            <div className="mb-6">
              <div className="text-xl font-bold text-gray-900 mb-2">{callWith}</div>
              <div className="text-gray-600">Incoming call...</div>
              {isSecretChat && (
                <div className="text-sm text-yellow-600 mt-2">🔒 End-to-end encrypted</div>
              )}
            </div>
            <div className="flex justify-center gap-6">
              <button
                className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 text-white flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200"
                onClick={() => answerCall()}
                title="Answer"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
              </button>
              <button
                className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200"
                onClick={rejectCall}
                title="Decline"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Outgoing call / Active call screen
  if (callState === 'calling' || callState === 'in-call') {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-sm w-full mx-4 shadow-2xl">
          <div className="text-center">
            <div className="flex justify-center mb-6 relative">
              <div className={`w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-4xl font-bold text-white shadow-2xl ${callState === 'calling' ? 'animate-pulse' : ''}`}>
                {callWith?.charAt(0).toUpperCase() || '?'}
              </div>
              {callState === 'calling' && (
                <div className="absolute -bottom-2 flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-white animate-bounce"></div>
                  <div className="w-2 h-2 rounded-full bg-white animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 rounded-full bg-white animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              )}
            </div>
            <div className="mb-6">
              <div className="text-2xl font-bold text-gray-900 mb-2">{callWith}</div>
              <div className="text-lg text-blue-600 font-medium">
                {callState === 'calling' ? (
                  <span className="animate-pulse">Calling...</span>
                ) : callStartTime ? (
                  <span className="font-mono">{formatCallDuration(Math.floor((Date.now() - callStartTime) / 1000))}</span>
                ) : (
                  <span className="font-mono">00:00</span>
                )}
              </div>
              {isSecretChat && (
                <div className="text-sm text-yellow-600 mt-2">🔒 End-to-end encrypted</div>
              )}
            </div>
            <div className="flex justify-center gap-4">
              {callState === 'calling' && (
                <button
                  className="w-12 h-12 rounded-full bg-green-500 hover:bg-green-600 text-white flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200"
                  onClick={() => {
                    console.log("🔧 MANUAL: Forcing caller to in-call state");
                    // This would need to be handled by parent component
                  }}
                  title="Force to in-call (debug)"
                >
                  ✅
                </button>
              )}
              <button
                className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 ${
                  isMuted
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-gray-600 hover:bg-gray-700 text-white'
                }`}
                onClick={toggleMute}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z"></path>
                    <line x1="23" y1="9" x2="17" y2="15"></line>
                    <line x1="17" y1="9" x2="23" y2="15"></line>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M11 5L6 9H2v6h4l5 4V5z"></path>
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
                  </svg>
                )}
              </button>
              <button
                className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200"
                onClick={endCall}
                title="End call"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default CallControls;

