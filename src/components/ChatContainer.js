import React, { useCallback } from "react";
import { useWebSocket } from "../hooks/useWebSocket";
import { useVoiceCall } from "../hooks/useVoiceCall";
import { useNotifications } from "../hooks/useNotifications";
import { useMessages } from "../hooks/useMessages";
import { useContacts } from "../hooks/useContacts";
import { useVoiceRecording } from "../hooks/useVoiceRecording";

// Import existing components
import ChatHeader from "./ChatHeader";
import ContactList from "./ContactList";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import CallControls from "./CallControls";
import Notifications from "./Notifications";
import ContextMenu from "./ContextMenu";
import TypingIndicator from "./TypingIndicator";

const ChatContainer = ({ username, token, onLogout }) => {
  // State for UI
  const [contextMenu, setContextMenu] = React.useState(null);
  const [hoveredMessageId, setHoveredMessageId] = React.useState(null);
  const [showMediaPicker, setShowMediaPicker] = React.useState(false);
  const [showGifPicker, setShowGifPicker] = React.useState(false);
  const [showStickerPicker, setShowStickerPicker] = React.useState(false);

  // Callback functions (defined before hooks)
  const handleIncomingMessage = useCallback((message) => {
    // This will be overridden after hooks are initialized
  }, []);

  const handleTypingUpdate = useCallback((event) => {
    // This will be overridden after hooks are initialized
  }, []);

  const handleCallSignal = useCallback((signal) => {
    // This will be overridden after hooks are initialized
  }, []);

  // Initialize all hooks
  const {
    connected,
    connectionError,
    sendMessage: sendWebSocketMessage,
    sendTypingIndicator,
    sendCallSignal,
  } = useWebSocket(username, token, handleIncomingMessage, handleTypingUpdate, handleCallSignal);

  const {
    notifications,
    handleNewMessageNotification,
    removeNotification,
  } = useNotifications();

  const {
    filteredContacts,
    loadingContacts,
    onlineUsers,
    selectedContact,
    searchQuery,
    sidebarOpen,
    setSearchQuery,
    setSidebarOpen,
    handleContactClick,
  } = useContacts(token, username);

  const {
    messages,
    loadingMessages,
    isTyping,
    editingMessageId,
    editText,
    setEditText,
    replyingToMessage,
    isSecretChat,
    setIsSecretChat,
    selfDestructSeconds,
    setSelfDestructSeconds,
    messagesEndRef,
    sendMessage,
    handleIncomingMessage: handleIncomingMessageFromMessages,
    handleTypingUpdate: handleTypingUpdateFromMessages,
    editMessage,
    cancelEdit,
    saveEdit,
    deleteMessage,
    replyToMessage,
    cancelReply,
    scrollToBottom,
    findQuotedMessage,
  } = useMessages(
    username,
    token,
    sendWebSocketMessage,
    selectedContact,
    handleNewMessageNotification
  );

  // Update the callbacks to use the messages hook handlers
  React.useEffect(() => {
    if (handleIncomingMessageFromMessages) {
      // Override the placeholder function with the real one
      Object.assign(handleIncomingMessage, handleIncomingMessageFromMessages);
    }
  }, [handleIncomingMessage, handleIncomingMessageFromMessages]);

  React.useEffect(() => {
    if (handleTypingUpdateFromMessages) {
      Object.assign(handleTypingUpdate, handleTypingUpdateFromMessages);
    }
  }, [handleTypingUpdate, handleTypingUpdateFromMessages]);

  const {
    callState,
    callWith,
    isCallInitiator,
    isMuted,
    callStartTime,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleMute,
    handleCallSignal: handleVoiceCallSignal,
  } = useVoiceCall(sendCallSignal, username);

  // Override the voice call signal handler
  React.useEffect(() => {
    if (handleVoiceCallSignal) {
      Object.assign(handleCallSignal, handleVoiceCallSignal);
    }
  }, [handleCallSignal, handleVoiceCallSignal]);

  const {
    recordingVoice,
    recordingTime,
    startVoiceRecording,
    stopVoiceRecording,
    formatRecordingTime,
  } = useVoiceRecording(sendMessage, selectedContact);

  // Handle text input change
  const handleTextChange = useCallback((e) => {
    if (!e || typeof e !== 'object' || !e.target) {
      console.warn("Invalid event passed to handleTextChange:", e);
      return;
    }

    const newText = e.target && e.target.value !== undefined
      ? String(e.target.value)
      : '';

    // Send typing indicator
    sendTypingIndicator(selectedContact, newText.trim().length > 0);

    // This would normally update a text state, but since we're using hooks now,
    // we need to pass this through the message input component
    // For now, we'll just handle the typing indicator
  }, [selectedContact, sendTypingIndicator]);

  // Handle file upload
  const handleFileUpload = useCallback(async (file, messageType = "file") => {
    if (!file || !selectedContact) {
      console.error("No file or contact selected");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("messageType", messageType);

      const response = await fetch("https://helmet-consider-bible-rent.trycloudflare.com/api/media/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        const mediaData = await response.json();
        console.log("Upload successful:", mediaData);
        await sendMessage("", messageType, mediaData);
      } else {
        const errorText = await response.text();
        console.error("File upload failed:", response.status, errorText);
        alert(`Failed to upload file: ${errorText || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      alert(`Error uploading file: ${error.message}`);
    }
  }, [selectedContact, token, sendMessage]);

  // Handle context menu
  const handleContextMenu = useCallback((e, message) => {
    e.preventDefault();
    if (message.deleted) return;

    // Calculate position to keep menu on screen
    let x = e.clientX;
    let y = e.clientY;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const menuWidth = 160;
    const menuHeight = 120;

    if (x + menuWidth > viewportWidth) {
      x = viewportWidth - menuWidth - 10;
    }

    if (y + menuHeight > viewportHeight) {
      y = viewportHeight - menuHeight - 10;
    }

    x = Math.max(10, x);
    y = Math.max(10, y);

    setContextMenu({
      x: x,
      y: y,
      message: message
    });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const handleReplyFromContext = useCallback(() => {
    if (contextMenu?.message) {
      replyToMessage(contextMenu.message);
      setContextMenu(null);
    }
  }, [contextMenu, replyToMessage]);


  return (
    <div className="w-full h-screen bg-white flex flex-col overflow-hidden">
      <Notifications notifications={notifications} removeNotification={removeNotification} />
      <ChatHeader connected={connected} username={username} onLogout={onLogout} />

      <main className="flex-1 grid grid-cols-1 md:grid-cols-[320px_1fr] min-h-0 overflow-hidden">
        <ContactList
          contacts={filteredContacts}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedContact={selectedContact}
          loadingContacts={loadingContacts}
          connectionError={connectionError}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          onContactClick={handleContactClick}
          formatTime={(timestamp) => {
            if (!timestamp) return "";
            const date = new Date(timestamp);
            const now = new Date();
            const diffMs = now - date;
            const diffMins = Math.floor(diffMs / 60000);

            if (diffMins < 1) return "Just now";
            if (diffMins < 60) return `${diffMins}m ago`;
            if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;

            return date.toLocaleDateString();
          }}
          onlineUsers={onlineUsers}
        />

        <section className="flex flex-col bg-gray-100 relative h-full min-h-0 max-h-full overflow-hidden">
          <button
            className="absolute top-3 left-3 w-10 h-10 border-none bg-white/90 rounded-lg text-xl cursor-pointer flex items-center justify-center z-5 text-gray-700 shadow-md hover:bg-white md:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            ☰
          </button>

          {!selectedContact ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-gray-600">
              <div className="text-6xl mb-4">💬</div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">Select a contact to start chatting</h3>
              <p className="text-sm text-gray-600">Choose a contact from the sidebar to begin your conversation</p>
            </div>
          ) : (
            <>
              <div className="p-3 bg-white border-b border-gray-200 flex items-center justify-between shadow-sm flex-shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white flex items-center justify-center font-semibold text-base flex-shrink-0">
                    {selectedContact.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-semibold text-base text-gray-900 flex items-center gap-2">{selectedContact}</div>
                    <div className="flex gap-2 ml-auto">
                      <button
                        className="text-xl disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 p-1 rounded"
                        onClick={() => startCall(selectedContact)}
                        title="Start voice call"
                        disabled={callState !== 'idle' || !connected}
                      >
                        📞
                      </button>
                    </div>
                    <div className="text-sm text-gray-600 flex items-center gap-1.5">
                      {isTyping ? (
                        <TypingIndicator />
                      ) : onlineUsers.has(selectedContact) ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-green-500 shadow-lg shadow-green-500/50 animate-pulse"></span>
                          Online
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                          Offline
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <MessageList
                messages={messages}
                loadingMessages={loadingMessages}
                username={username}
                selectedContact={selectedContact}
                editingMessageId={editingMessageId}
                editText={editText}
                setEditText={setEditText}
                hoveredMessageId={hoveredMessageId}
                setHoveredMessageId={setHoveredMessageId}
                onContextMenu={handleContextMenu}
                onSaveEdit={saveEdit}
                onCancelEdit={cancelEdit}
                findQuotedMessage={findQuotedMessage}
                formatMessageTime={(timestamp) => {
                  if (!timestamp) return "";
                  const date = new Date(timestamp);
                  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                }}
                formatFileSize={(bytes) => {
                  if (bytes === 0) return "0 Bytes";
                  const k = 1024;
                  const sizes = ["Bytes", "KB", "MB", "GB"];
                  const i = Math.floor(Math.log(bytes) / Math.log(k));
                  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
                }}
                scrollToBottom={scrollToBottom}
              >
                <div ref={messagesEndRef} />
              </MessageList>

              <MessageInput
                replyingToMessage={replyingToMessage}
                handleCancelReply={cancelReply}
                isSecretChat={isSecretChat}
                setIsSecretChat={setIsSecretChat}
                selfDestructSeconds={selfDestructSeconds}
                setSelfDestructSeconds={setSelfDestructSeconds}
                showMediaPicker={showMediaPicker}
                setShowMediaPicker={setShowMediaPicker}
                handleFileUpload={handleFileUpload}
                showGifPicker={showGifPicker}
                setShowGifPicker={setShowGifPicker}
                showStickerPicker={showStickerPicker}
                setShowStickerPicker={setShowStickerPicker}
                recordingVoice={recordingVoice}
                recordingTime={recordingTime}
                formatRecordingTime={formatRecordingTime}
                startVoiceRecording={startVoiceRecording}
                stopVoiceRecording={stopVoiceRecording}
                handleTextChange={handleTextChange}
                sendMessage={sendMessage}
                username={username}
                selectedContact={selectedContact}
                stompClientRef={{ current: { connected } }} // Simplified
                connected={connected}
              />

              <CallControls
                callState={callState}
                callWith={callWith}
                isCallInitiator={isCallInitiator}
                isMuted={isMuted}
                callStartTime={callStartTime}
                isSecretChat={isSecretChat}
                formatCallDuration={(seconds) => {
                  const hours = Math.floor(seconds / 3600);
                  const mins = Math.floor((seconds % 3600) / 60);
                  const secs = seconds % 60;
                  if (hours > 0) {
                    return `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
                  }
                  return `${mins}:${secs.toString().padStart(2, '0')}`;
                }}
                answerCall={answerCall}
                rejectCall={rejectCall}
                endCall={endCall}
                toggleMute={toggleMute}
              />
            </>
          )}
        </section>
      </main>

      <ContextMenu
        contextMenu={contextMenu}
        closeContextMenu={closeContextMenu}
        onReply={handleReplyFromContext}
        onEdit={editMessage}
        onDelete={deleteMessage}
        currentUser={username}
      />
    </div>
  );
};

export default ChatContainer;
