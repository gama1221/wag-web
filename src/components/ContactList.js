import React from 'react';

const ContactList = ({
  contacts,
  searchQuery,
  setSearchQuery,
  selectedContact,
  loadingContacts,
  connectionError,
  sidebarOpen,
  setSidebarOpen,
  onContactClick,
  formatTime
}) => {
  const filteredContacts = contacts.filter((contact) =>
    contact.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <aside className={`border-r border-gray-200 bg-gray-50 flex flex-col overflow-hidden h-full ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} transition-transform md:translate-x-0 md:relative absolute inset-y-0 left-0 z-40 md:z-auto w-full md:w-80`}>
      <button
        className="absolute top-3 right-3 w-8 h-8 border-none bg-gray-100 rounded-full text-xl cursor-pointer flex items-center justify-center z-10 text-gray-600 hover:bg-gray-200 md:hidden"
        onClick={() => setSidebarOpen(false)}
        aria-label="Close sidebar"
      >
        ×
      </button>
      <div className="p-4 border-b border-gray-200 bg-white flex-shrink-0">
        <h2 className="m-0 text-xl font-semibold text-gray-900">Chats</h2>
        {connectionError && (
          <div className="mt-2 text-xs text-red-600">{connectionError}</div>
        )}
      </div>

      <div className="p-3 bg-white border-b border-gray-200 flex-shrink-0">
        <input
          type="text"
          className="w-full border border-gray-200 rounded-full px-4 py-2 text-sm outline-none transition-all bg-gray-50 focus:bg-white focus:border-blue-400 focus:shadow-sm"
          placeholder="Search contacts..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {loadingContacts ? (
        <div className="flex items-center justify-center py-8 text-gray-500">Loading contacts...</div>
      ) : filteredContacts.length === 0 ? (
        <div className="flex items-center justify-center py-8 text-gray-500 text-sm">
          {searchQuery ? "No contacts found" : "No contacts yet"}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto overflow-x-hidden py-2 min-h-0 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
          {filteredContacts.map((contact) => (
            <div
              key={contact.username}
              className={`flex items-center gap-3 p-3 mx-5 cursor-pointer transition-colors border-l-4 ${
                selectedContact === contact.username
                  ? "bg-blue-50 border-blue-500"
                  : "border-transparent hover:bg-gray-100"
              }`}
              onClick={() => onContactClick(contact.username)}
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white flex items-center justify-center font-semibold text-lg flex-shrink-0 shadow-lg">
                {contact.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="font-semibold text-sm text-gray-900 flex-1 truncate">{contact.username}</div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {contact.unreadCount > 0 && (
                      <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full min-w-[20px] text-center shadow-lg animate-pulse">
                        {contact.unreadCount > 99 ? "99+" : contact.unreadCount}
                      </span>
                    )}
                    {contact.messageCount > 0 && (
                      <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center shadow-md">
                        {contact.messageCount > 99 ? "99+" : contact.messageCount}
                      </span>
                    )}
                  </div>
                </div>
                {contact.lastMessage && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-gray-600 truncate flex-1">
                      {contact.lastMessageIsFromMe && "You: "}
                      {contact.lastMessage.length > 30
                        ? contact.lastMessage.substring(0, 30) + "..."
                        : contact.lastMessage}
                    </span>
                    {contact.lastMessageTime && (
                      <span className="text-xs text-gray-400 flex-shrink-0">
                        {formatTime(contact.lastMessageTime)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
};

export default ContactList;

