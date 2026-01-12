import { useState, useEffect, useCallback } from "react";
import { API_BASE_URL } from "../Chat";

export const useContacts = (token, username) => {
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [selectedContact, setSelectedContact] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Fetch contacts
  const fetchContacts = useCallback(async () => {
    try {
      setLoadingContacts(true);
      const response = await fetch(`${API_BASE_URL}/api/contacts`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setContacts(data);
        // Update online users set
        const onlineSet = new Set(data.filter(c => c.isOnline).map(c => c.username));
        setOnlineUsers(onlineSet);
        console.log("Online users:", Array.from(onlineSet));
        console.log("Contacts with online status:", data.map(c => ({ username: c.username, isOnline: c.isOnline })));
      }
    } catch (err) {
      console.error("Failed to fetch contacts:", err);
    } finally {
      setLoadingContacts(false);
    }
  }, [token]);

  // Mark messages as read
  const markAsRead = useCallback(async (contactUsername) => {
    if (!contactUsername) return;

    // Immediately update local contacts state to clear unread count (optimistic update)
    setContacts((prevContacts) =>
      prevContacts.map((contact) =>
        contact.username === contactUsername
          ? { ...contact, unreadCount: 0 }
          : contact
      )
    );

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/mark-read?otherUser=${encodeURIComponent(contactUsername)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      if (response.ok) {
        // Refresh from server to ensure consistency (but UI already updated)
        setTimeout(() => fetchContacts(), 300);
      }
    } catch (err) {
      console.error("Failed to mark as read:", err);
      // On error, refresh to get correct state from server
      fetchContacts();
    }
  }, [token, fetchContacts]);

  // Handle contact click
  const handleContactClick = useCallback(async (contactUsername) => {
    setSelectedContact(contactUsername);
    setSidebarOpen(false); // Close sidebar on mobile after selecting contact

    // Mark as read immediately when selecting contact
    await markAsRead(contactUsername);
  }, [markAsRead]);

  // Update contact with new message
  const updateContactWithMessage = useCallback((message) => {
    setContacts((prevContacts) => {
      return prevContacts.map((contact) => {
        // Check if this contact is involved in the message
        const isSender = message.sender === contact.username;
        const isReceiver = message.receiver === contact.username;

        if (isSender || isReceiver) {
          // Update last message and unread count
          const newUnreadCount = (isReceiver && message.sender !== username)
            ? (contact.unreadCount || 0) + 1
            : contact.unreadCount || 0;

          return {
            ...contact,
            lastMessage: message,
            unreadCount: newUnreadCount,
            lastMessageTime: message.timestamp,
          };
        }
        return contact;
      });
    });
  }, [username]);

  // Filter contacts based on search query
  const filteredContacts = contacts.filter(contact => {
    if (!searchQuery.trim()) return true;
    return contact.username.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Auto-refresh contacts every 10 seconds to update online status
  useEffect(() => {
    fetchContacts();
    const interval = setInterval(() => {
      fetchContacts();
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchContacts]);

  return {
    contacts,
    filteredContacts,
    loadingContacts,
    onlineUsers,
    selectedContact,
    searchQuery,
    sidebarOpen,
    setSearchQuery,
    setSidebarOpen,
    fetchContacts,
    markAsRead,
    handleContactClick,
    updateContactWithMessage,
    setSelectedContact,
  };
};
