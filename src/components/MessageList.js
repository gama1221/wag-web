import React, { useRef } from 'react';

const MessageList = ({
  messages,
  loadingMessages,
  username,
  selectedContact,
  editingMessageId,
  editText,
  setEditText,
  hoveredMessageId,
  setHoveredMessageId,
  onContextMenu,
  onSaveEdit,
  onCancelEdit,
  findQuotedMessage,
  formatMessageTime,
  formatFileSize,
  scrollToBottom
}) => {
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const handleScroll = () => {
    // This would need to be passed from parent
    // handleMessagesScroll logic would go here
  };

  const renderMessageContent = (msg, isOwn) => {
    if (msg.deleted) {
      return (
        <div className="text-sm text-gray-500 italic">
          <span>This message was deleted</span>
        </div>
      );
    }

    const API_BASE_URL = process.env.REACT_APP_API_URL ||
      (window.location.protocol === 'https:'
        ? "https://helmet-consider-bible-rent.trycloudflare.com/"
        : "http://localhost:8080");

    return (
      <>
        {msg.messageType === "image" && msg.mediaUrl ? (
          <div className="mb-1">
            <img
              src={`${API_BASE_URL}${msg.mediaUrl}`}
              alt={msg.content || "Image"}
              className="max-w-full max-h-96 rounded-lg cursor-pointer object-contain"
              onClick={() => window.open(`${API_BASE_URL}${msg.mediaUrl}`, '_blank')}
            />
            {msg.content && <div className="text-sm text-gray-900 leading-relaxed mt-1">{msg.content}</div>}
          </div>
        ) : msg.messageType === "video" && msg.mediaUrl ? (
          <div className="mb-1">
            <video
              src={`${API_BASE_URL}${msg.mediaUrl}`}
              controls
              className="max-w-full max-h-96 rounded-lg"
            />
            {msg.content && <div className="text-sm text-gray-900 leading-relaxed mt-1">{msg.content}</div>}
          </div>
        ) : msg.messageType === "voice" && msg.mediaUrl ? (
          <div className="my-2">
            <audio
              src={`${API_BASE_URL}${msg.mediaUrl}`}
              controls
              className="w-full"
              preload="auto"
              crossOrigin="anonymous"
            />
            {msg.content && <div className="text-sm text-gray-900 leading-relaxed mt-1">{msg.content}</div>}
          </div>
        ) : msg.messageType === "file" && msg.mediaUrl ? (
          <div className="p-2 bg-white/10 rounded-md">
            <a
              href={`${API_BASE_URL}${msg.mediaUrl}`}
              download={msg.fileName}
              className="text-white no-underline flex items-center gap-2 text-sm hover:underline"
            >
              📎 {msg.fileName || "File"}
              {msg.fileSize && ` (${formatFileSize(msg.fileSize)})`}
            </a>
            {msg.content && <div className="text-sm text-gray-900 leading-relaxed mt-1">{msg.content}</div>}
          </div>
        ) : msg.messageType === "gif" && msg.mediaUrl ? (
          <div className="mb-1">
            <img
              src={msg.mediaUrl}
              alt="GIF"
              className="max-w-full max-h-72 rounded-lg cursor-pointer"
            />
            {msg.content && <div className="text-sm text-gray-900 leading-relaxed mt-1">{msg.content}</div>}
          </div>
        ) : msg.messageType === "sticker" ? (
          <div className="text-6xl leading-none text-center p-2">
            <span className="inline-block">{msg.content}</span>
          </div>
        ) : (
          <div className="text-sm text-gray-900 leading-relaxed">
            {msg.content}
          </div>
        )}
        {msg.isSecret && (
          <div className="text-xs text-orange-600 font-medium mt-1">
            🔒 Secret Chat
          </div>
        )}
        {msg.selfDestructSeconds && msg.expiresAt && (
          <div className="text-xs text-red-600 font-medium mt-1">
            ⏱️ Self-destructs in {Math.max(0, Math.ceil((new Date(msg.expiresAt) - new Date()) / 1000))}s
          </div>
        )}
        {msg.edited && (
          <span className="text-xs text-gray-500 italic ml-1"> (edited)</span>
        )}
      </>
    );
  };

  return (
    <div
      className="flex-1 p-5 overflow-y-auto overflow-x-hidden flex flex-col gap-2 scroll-smooth min-h-0 relative scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
      ref={messagesContainerRef}
      onScroll={handleScroll}
    >
      {loadingMessages ? (
        <div className="flex items-center justify-center py-8 text-gray-500">Loading messages...</div>
      ) : messages.length === 0 ? (
        <div className="m-auto text-center text-gray-400 text-sm py-10">
          No messages yet. Start the conversation!
        </div>
      ) : (
        messages.map((msg, idx) => {
          const isOwn = msg.sender === username;
          const isEditing = editingMessageId === msg.id;
          const isHovered = hoveredMessageId === msg.id;

          return (
            <div
              key={msg.id || idx}
              data-message-id={msg.id}
              className={`flex animate-in slide-in-from-bottom-2 duration-200 ${isOwn ? "justify-end" : "justify-start"}`}
              onMouseEnter={() => !msg.deleted && setHoveredMessageId(msg.id)}
              onMouseLeave={() => setHoveredMessageId(null)}
              onContextMenu={(e) => onContextMenu(e, msg)}
            >
              <div className={`max-w-[65%] p-2 rounded-lg relative break-words shadow-sm ${isOwn ? "bg-green-100 rounded-br-sm" : "bg-white rounded-bl-sm"}`}>
                {isEditing ? (
                  <div className="flex flex-col gap-2">
                    <input
                      className="border-2 border-blue-400 rounded-md px-3 py-2 text-sm outline-none bg-white w-full"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          onSaveEdit();
                        } else if (e.key === "Escape") {
                          onCancelEdit();
                        }
                      }}
                      autoFocus
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600 transition-colors"
                        onClick={() => onSaveEdit()}
                      >
                        Save
                      </button>
                      <button
                        className="bg-gray-500 text-white px-3 py-1 rounded text-sm hover:bg-gray-600 transition-colors"
                        onClick={onCancelEdit}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {msg.forwardedFrom && (
                      <div className="text-xs text-gray-600 mb-1">
                        <span>↪️ Forwarded from {msg.forwardedFrom}</span>
                      </div>
                    )}
                    {msg.replyTo && (() => {
                      const quotedMsg = findQuotedMessage(msg.replyTo);
                      return quotedMsg ? (
                        <div
                          className={`border-l-4 pl-3 py-2 my-2 cursor-pointer rounded transition-colors ${isOwn ? "bg-blue-50 border-blue-200" : "bg-gray-50 border-gray-300"}`}
                          onClick={() => {
                            // Scroll to the quoted message
                            const quotedElement = document.querySelector(`[data-message-id="${quotedMsg.id}"]`);
                            if (quotedElement) {
                              quotedElement.scrollIntoView({ behavior: "smooth", block: "center" });
                              // Highlight briefly
                              quotedElement.classList.add("ring-2", "ring-blue-400");
                              setTimeout(() => {
                                quotedElement.classList.remove("ring-2", "ring-blue-400");
                              }, 2000);
                            }
                          }}
                        >
                          <div className={`text-xs font-medium mb-1 ${isOwn ? "text-blue-600" : "text-gray-600"}`}>
                            {quotedMsg.sender === username ? "You" : quotedMsg.sender}
                          </div>
                          <div className={`text-xs ${isOwn ? "text-blue-700" : "text-gray-700"}`}>
                            {quotedMsg.deleted
                              ? "This message was deleted"
                              : quotedMsg.content.length > 50
                              ? quotedMsg.content.substring(0, 50) + "..."
                              : quotedMsg.content}
                          </div>
                        </div>
                      ) : null;
                    })()}
                    {renderMessageContent(msg, isOwn)}
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <div className={`text-xs ${isOwn ? "text-blue-600" : "text-gray-500"} text-right`}>
                        {formatMessageTime(msg.timestamp)}
                      </div>
                      {!msg.deleted && isHovered && (
                        <div className="flex gap-1 opacity-0 hover:opacity-100 transition-opacity">
                          {/* Action buttons would go here */}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;

