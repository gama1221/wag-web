import React from 'react';

const MessageInput = ({
  replyingToMessage,
  handleCancelReply,
  isSecretChat,
  setIsSecretChat,
  selfDestructSeconds,
  setSelfDestructSeconds,
  showMediaPicker,
  setShowMediaPicker,
  handleFileUpload,
  showGifPicker,
  setShowGifPicker,
  showStickerPicker,
  setShowStickerPicker,
  recordingVoice,
  recordingTime,
  formatRecordingTime,
  startVoiceRecording,
  stopVoiceRecording,
  handleTextChange,
  sendMessage,
  username,
  selectedContact,
  stompClientRef,
  connected
}) => {
  const [text, setText] = React.useState('');
  return (
    <>
      {replyingToMessage && (
        <div className="p-2.5 bg-gray-100 border-t border-b border-gray-200">
          <div className="bg-white border-l-4 border-blue-500 rounded-lg p-3">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs font-semibold text-blue-600">
                Replying to {replyingToMessage.sender === username ? "yourself" : String(replyingToMessage.sender || '')}
              </span>
              <button
                className="bg-none border-none text-lg text-gray-400 cursor-pointer p-0 w-5 h-5 flex items-center justify-center rounded-full hover:bg-gray-100 hover:text-gray-600 transition-colors"
                onClick={handleCancelReply}
                title="Cancel reply"
              >
                ×
              </button>
            </div>
            <div className="text-xs text-gray-600 overflow-hidden line-clamp-2">
              {replyingToMessage.deleted
                ? "This message was deleted"
                : (typeof replyingToMessage.content === 'string' && replyingToMessage.content.length > 60)
                ? replyingToMessage.content.substring(0, 60) + "..."
                : String(replyingToMessage.content || '')}
            </div>
          </div>
        </div>
      )}

      {/* Secret Chat Toggle */}
      <div className="p-2 bg-white/5 border-b border-white/10 flex items-center gap-3 flex-wrap">
        <label className="flex items-center gap-2 cursor-pointer text-white text-sm">
          <input
            type="checkbox"
            checked={isSecretChat}
            onChange={(e) => setIsSecretChat(e.target.checked)}
            className="cursor-pointer"
          />
          <span>🔒 Secret Chat (End-to-End Encrypted)</span>
        </label>
        {isSecretChat && (
          <select
            className="px-3 py-1.5 rounded-md border border-white/20 bg-white/10 text-white text-sm"
            value={selfDestructSeconds || ""}
            onChange={(e) => setSelfDestructSeconds(e.target.value ? parseInt(e.target.value) : null)}
          >
            <option value="">No self-destruct</option>
            <option value="5">5 seconds</option>
            <option value="10">10 seconds</option>
            <option value="30">30 seconds</option>
            <option value="60">1 minute</option>
            <option value="300">5 minutes</option>
            <option value="3600">1 hour</option>
          </select>
        )}
      </div>

      <div className="p-3 bg-white border-t border-gray-200 flex gap-2 items-center flex-shrink-0">
        {/* Media Picker Button */}
        <div className="relative">
          <button
            type="button"
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
            onClick={() => setShowMediaPicker(!showMediaPicker)}
            title="Attach media"
          >
            📎
          </button>
          {showMediaPicker && (
            <div className="absolute bottom-full left-0 mb-2 bg-gray-800 rounded-lg p-2 shadow-xl z-10 flex flex-col gap-1 min-w-[150px]">
              <label className="px-3 py-2 bg-white/5 rounded-md text-white cursor-pointer text-sm hover:bg-white/10 transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setShowMediaPicker(false);
                      await handleFileUpload(file, "image");
                      e.target.value = '';
                    }
                  }}
                  style={{ display: "none" }}
                />
                📷 Photo
              </label>
              <label className="px-3 py-2 bg-white/5 rounded-md text-white cursor-pointer text-sm hover:bg-white/10 transition-colors">
                <input
                  type="file"
                  accept="video/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setShowMediaPicker(false);
                      await handleFileUpload(file, "video");
                      e.target.value = '';
                    }
                  }}
                  style={{ display: "none" }}
                />
                🎥 Video
              </label>
              <label className="px-3 py-2 bg-white/5 rounded-md text-white cursor-pointer text-sm hover:bg-white/10 transition-colors">
                <input
                  type="file"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setShowMediaPicker(false);
                      await handleFileUpload(file, "file");
                      e.target.value = '';
                    }
                  }}
                  style={{ display: "none" }}
                />
                📄 File
              </label>
              <button
                className="px-3 py-2 bg-white/5 rounded-md text-white cursor-pointer text-sm hover:bg-white/10 transition-colors text-left"
                onClick={() => {
                  setShowGifPicker(true);
                  setShowMediaPicker(false);
                }}
              >
                🎬 GIF
              </button>
              <button
                className="px-3 py-2 bg-white/5 rounded-md text-white cursor-pointer text-sm hover:bg-white/10 transition-colors text-left"
                onClick={() => {
                  setShowStickerPicker(true);
                  setShowMediaPicker(false);
                }}
              >
                😀 Sticker
              </button>
            </div>
          )}
        </div>

        {/* Voice Recording Button */}
        {recordingVoice ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="p-2 text-red-600 hover:bg-red-50 rounded-full transition-colors"
              onClick={stopVoiceRecording}
              title="Stop recording"
            >
              ⏹️
            </button>
            <span className="text-sm text-red-600 font-medium">{formatRecordingTime(recordingTime)}</span>
          </div>
        ) : (
          <button
            type="button"
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
            onClick={() => startVoiceRecording()}
            title="Record voice message"
          >
            🎤
          </button>
        )}

        <input
          className="flex-1 border-none bg-gray-100 rounded-full px-4 py-2.5 text-sm outline-none transition-colors focus:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
          placeholder={
            replyingToMessage
              ? `Reply to ${replyingToMessage.sender === username ? "yourself" : String(replyingToMessage.sender || '')}...`
              : `Message ${selectedContact || ''}...`
          }
          value={typeof text === 'string' ? text : String(text || '')}
          onChange={handleTextChange}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (text.trim()) {
                sendMessage(text.trim());
                setText(''); // Clear the input after sending
              }
              // Stop typing when message is sent
              const client = stompClientRef.current;
              if (client && connected && selectedContact && client.connected) {
                try {
                  client.publish({
                    destination: "/app/typing.stop",
                    body: JSON.stringify({
                      receiver: selectedContact,
                      typing: false,
                    }),
                  });
                } catch (err) {
                  console.error("Error sending typing stop:", err);
                }
              }
            }
          }}
          disabled={!connected || !selectedContact}
        />

        <button
          type="button"
          className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          onClick={sendMessage}
          disabled={!connected || !selectedContact || (!text.trim() && !recordingVoice)}
          title="Send message"
        >
          ➤
        </button>
      </div>
    </>
  );
};

export default MessageInput;

