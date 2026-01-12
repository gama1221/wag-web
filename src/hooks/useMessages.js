import { useState, useRef, useEffect, useCallback } from "react";
import { encryptMessage, decryptMessage, getConversationKey } from "../utils/encryption";
import { API_BASE_URL } from "../Chat";

export const useMessages = (username, token, sendWebSocketMessage, selectedContact, onNewMessage) => {
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState("");
  const [replyingToMessage, setReplyingToMessage] = useState(null);
  const [isSecretChat, setIsSecretChat] = useState(false);
  const [selfDestructSeconds, setSelfDestructSeconds] = useState(null);

  // Refs
  const messagesEndRef = useRef(null);
  const isNearBottomRef = useRef(true);

  // Helper function to sanitize values for JSON serialization
  const sanitizeForJSON = useCallback((value) => {
    // Handle null/undefined
    if (value === null || value === undefined) {
      return null;
    }

    // Handle primitives
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return value;
    }

    // Handle Date objects
    if (value instanceof Date) {
      return value.toISOString();
    }

    // Convert everything else to string to avoid circular references
    if (typeof value === 'object') {
      // If it has an id property, use that
      if (value.id !== undefined) {
        return typeof value.id === 'string' || typeof value.id === 'number' ? value.id : String(value.id);
      }
      // Otherwise, try to convert to string
      return String(value);
    }

    return String(value);
  }, []);

  // Fetch messages for selected contact
  const fetchMessages = useCallback(async (contactUsername) => {
    try {
      setLoadingMessages(true);
      const response = await fetch(
        `${API_BASE_URL}/api/messages?otherUser=${encodeURIComponent(contactUsername)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        // Sort messages by timestamp
        const sorted = data.sort((a, b) => {
          const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
          const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
          return timeA - timeB;
        });
        setMessages(sorted);
      }
    } catch (err) {
      console.error("Failed to fetch messages:", err);
    } finally {
      setLoadingMessages(false);
    }
  }, [token]);

  // Scroll to bottom
  const scrollToBottom = useCallback((force = false) => {
    if (messagesEndRef.current) {
      if (force || isNearBottomRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        isNearBottomRef.current = true;
      }
    }
  }, []);

  // Send message
  const sendMessage = useCallback(async (content, messageType = "text", mediaData = null) => {
    const messageContent = content.trim();
    if (!messageContent && !mediaData) {
      return;
    }

    // Ensure messageContent is a string
    let finalContent = typeof messageContent === 'string'
      ? messageContent
      : String(messageContent || '');

    // Encrypt if secret chat
    if (isSecretChat && finalContent) {
      try {
        const key = getConversationKey(username, selectedContact);
        finalContent = await encryptMessage(finalContent, key);
      } catch (error) {
        console.error("Encryption failed:", error);
      }
    }

    // Safely extract replyTo ID
    let replyToId = null;
    if (replyingToMessage) {
      replyToId = sanitizeForJSON(replyingToMessage.id || replyingToMessage);
    }

    // Sanitize all values to ensure they're JSON-serializable
    const message = {
      receiver: sanitizeForJSON(selectedContact),
      content: sanitizeForJSON(finalContent),
      messageType: sanitizeForJSON(mediaData ? mediaData.messageType : messageType),
      mediaUrl: sanitizeForJSON(mediaData?.mediaUrl),
      fileName: sanitizeForJSON(mediaData?.fileName),
      fileSize: typeof mediaData?.fileSize === 'number' ? mediaData.fileSize : null,
      mimeType: sanitizeForJSON(mediaData?.mimeType),
      isSecret: Boolean(isSecretChat),
      encrypted: Boolean(isSecretChat && messageContent),
      selfDestructSeconds: typeof selfDestructSeconds === 'number' ? selfDestructSeconds : null,
      replyTo: replyToId,
    };

    const success = sendWebSocketMessage(message);
    if (!success) {
      alert("Error sending message. Please try again.");
      return;
    }

    // Optimistically add message to UI
    const optimisticMessage = {
      sender: username,
      receiver: selectedContact,
      content: messageContent, // Show decrypted content to sender
      messageType: message.messageType,
      mediaUrl: message.mediaUrl,
      fileName: message.fileName,
      fileSize: message.fileSize,
      mimeType: message.mimeType,
      isSecret: isSecretChat,
      encrypted: message.encrypted,
      selfDestructSeconds: selfDestructSeconds,
      expiresAt: selfDestructSeconds ? new Date(Date.now() + selfDestructSeconds * 1000).toISOString() : null,
      timestamp: new Date().toISOString(),
      isOptimistic: true,
      replyTo: replyToId,
    };

    setMessages((prev) => {
      const updated = [...prev, optimisticMessage].sort((a, b) => {
        const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return timeA - timeB;
      });
      return updated;
    });

    setReplyingToMessage(null);

    // Scroll to bottom when sending message
    setTimeout(() => {
      scrollToBottom(true);
    }, 100);

    return true;
  }, [username, selectedContact, isSecretChat, selfDestructSeconds, replyingToMessage, sendWebSocketMessage, sanitizeForJSON, scrollToBottom]);

  // Handle incoming message from WebSocket
  const handleIncomingMessage = useCallback(async (message) => {
    console.log("Received message via WebSocket:", message);

    // Check if it's part of the current conversation
    const isPartOfConversation = selectedContact && (
      (message.sender === selectedContact && message.receiver === username) ||
      (message.receiver === selectedContact && message.sender === username)
    );

    if (isPartOfConversation) {
      // Process message (decrypt if needed)
      let processedMessage = message;

      if (message.encrypted && message.isSecret && message.content) {
        try {
          const key = getConversationKey(username, selectedContact);
          const decrypted = await decryptMessage(message.content, key);
          processedMessage = { ...message, content: decrypted, decrypted: true };
        } catch (error) {
          console.error("Decryption failed:", error);
          processedMessage = message;
        }
      }

      setMessages((prev) => {
        // First, check if message already exists by ID
        if (processedMessage.id) {
          const existingIndex = prev.findIndex((m) => m.id === processedMessage.id);
          if (existingIndex !== -1) {
            // Update existing message
            const updated = [...prev];
            updated[existingIndex] = processedMessage;
            return updated.sort((a, b) => {
              const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
              const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
              return timeA - timeB;
            });
          }
        }

        // Check for optimistic message to replace
        const optimisticIndex = prev.findIndex((m) =>
          m.isOptimistic &&
          m.sender === processedMessage.sender &&
          m.receiver === processedMessage.receiver &&
          m.content === processedMessage.content &&
          (!m.id || m.id !== processedMessage.id) &&
          m.timestamp &&
          processedMessage.timestamp &&
          Math.abs(new Date(m.timestamp).getTime() - new Date(processedMessage.timestamp).getTime()) < 5000
        );

        if (optimisticIndex !== -1) {
          // Replace optimistic message with real one
          const updated = [...prev];
          updated[optimisticIndex] = processedMessage;
          return updated.sort((a, b) => {
            const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
            const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
            return timeA - timeB;
          });
        }

        // Check if message is a duplicate
        const isDuplicate = prev.some((m) =>
          (m.id && processedMessage.id && m.id === processedMessage.id) ||
          (m.sender === processedMessage.sender &&
           m.receiver === processedMessage.receiver &&
           m.content === processedMessage.content &&
           m.timestamp &&
           processedMessage.timestamp &&
           Math.abs(new Date(m.timestamp).getTime() - new Date(processedMessage.timestamp).getTime()) < 2000 &&
           !m.isOptimistic)
        );

        if (isDuplicate) {
          return prev;
        }

        // Add new message
        const updated = [...prev, processedMessage].sort((a, b) => {
          const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
          const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
          return timeA - timeB;
        });
        return updated;
      });

      // Show notification for new message
      onNewMessage?.(processedMessage);

      // Scroll to bottom after a short delay
      setTimeout(() => {
        if (isNearBottomRef.current && messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } else {
      // Message is not part of current conversation - show notification
      onNewMessage?.(message);
    }
  }, [username, selectedContact, onNewMessage]);

  // Handle typing indicator update
  const handleTypingUpdate = useCallback((event) => {
    const currentContact = selectedContact;
    // Only show typing if it's from the currently selected contact
    if (currentContact && event.sender === currentContact) {
      setIsTyping(event.typing);
      // Auto-hide typing after 3 seconds
      if (event.typing) {
        setTimeout(() => setIsTyping(false), 3000);
      }
    }
  }, [selectedContact]);

  // Handle message update (edit/delete)
  const handleMessageUpdate = useCallback((updatedMessage) => {
    if (
      selectedContact &&
      (updatedMessage.sender === selectedContact ||
       updatedMessage.receiver === selectedContact)
    ) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === updatedMessage.id ? updatedMessage : m
        )
      );
    }
  }, [selectedContact]);

  // Edit message
  const editMessage = useCallback((message) => {
    setEditingMessageId(message.id);
    setEditText(message.content);
  }, []);

  // Cancel edit
  const cancelEdit = useCallback(() => {
    setEditingMessageId(null);
    setEditText("");
  }, []);

  // Save edit
  const saveEdit = useCallback(async () => {
    if (!editingMessageId || !editText.trim()) {
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/messages/${editingMessageId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ content: editText.trim() }),
        }
      );

      if (response.ok) {
        setEditingMessageId(null);
        setEditText("");
      }
    } catch (err) {
      console.error("Failed to edit message:", err);
    }
  }, [editingMessageId, editText, token]);

  // Delete message
  const deleteMessage = useCallback(async (messageId) => {
    if (!window.confirm("Are you sure you want to delete this message?")) {
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/messages/${messageId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        // Message will be updated via WebSocket
      }
    } catch (err) {
      console.error("Failed to delete message:", err);
    }
  }, [token]);

  // Reply to message
  const replyToMessage = useCallback((message) => {
    const cleanMessage = {
      id: message.id,
      sender: message.sender,
      receiver: message.receiver,
      content: typeof message.content === 'string' ? message.content : String(message.content || ''),
      messageType: message.messageType,
      mediaUrl: message.mediaUrl || null,
      fileName: message.fileName || null,
      timestamp: message.timestamp,
      deleted: Boolean(message.deleted),
      edited: Boolean(message.edited)
    };
    setReplyingToMessage(cleanMessage);
  }, []);

  // Cancel reply
  const cancelReply = useCallback(() => {
    setReplyingToMessage(null);
  }, []);

  // Find quoted message
  const findQuotedMessage = useCallback((replyToId) => {
    return messages.find((m) => m.id === replyToId);
  }, [messages]);

  // Self-destruct timer handler
  useEffect(() => {
    const interval = setInterval(() => {
      setMessages((prev) => {
        const now = new Date();
        return prev.filter((msg) => {
          if (msg.expiresAt && msg.selfDestructSeconds) {
            const expiresAt = new Date(msg.expiresAt);
            if (now >= expiresAt) {
              return false;
            }
          }
          return true;
        });
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Decrypt messages on receive
  useEffect(() => {
    const decryptMessages = async () => {
      if (!selectedContact) return;

      const messagesToDecrypt = messages.filter(msg => msg.encrypted && msg.isSecret && msg.content && !msg.decrypted);
      if (messagesToDecrypt.length === 0) return;

      const key = getConversationKey(username, selectedContact);
      const decryptedMessages = await Promise.all(
        messagesToDecrypt.map(async (msg) => {
          try {
            const decrypted = await decryptMessage(msg.content, key);
            return { ...msg, content: decrypted, decrypted: true };
          } catch (error) {
            console.error("Decryption failed:", error);
            return msg;
          }
        })
      );

      setMessages((prev) => {
        return prev.map((msg) => {
          const decrypted = decryptedMessages.find(d => d.id === msg.id);
          return decrypted || msg;
        });
      });
    };

    if (selectedContact) {
      decryptMessages();
    }
  }, [selectedContact, messages, username]);

  // Fetch messages when contact is selected
  useEffect(() => {
    if (selectedContact) {
      fetchMessages(selectedContact);
      // Reset scroll position tracking when switching contacts
      isNearBottomRef.current = true;
    } else {
      setMessages([]);
    }
  }, [selectedContact, fetchMessages]);

  return {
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
    isNearBottomRef,
    fetchMessages,
    sendMessage,
    handleIncomingMessage,
    handleTypingUpdate,
    handleMessageUpdate,
    editMessage,
    cancelEdit,
    saveEdit,
    deleteMessage,
    replyToMessage,
    cancelReply,
    scrollToBottom,
    findQuotedMessage,
  };
};
