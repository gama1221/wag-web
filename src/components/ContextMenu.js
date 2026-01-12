import React from 'react';

const ContextMenu = ({
  contextMenu,
  closeContextMenu,
  onReply,
  onForward,
  onEdit,
  onDelete,
  currentUser
}) => {
  if (!contextMenu) return null;

  const message = contextMenu.message;
  const isOwnMessage = message?.sender === currentUser;

  return (
    <>
      {/* Overlay to close context menu */}
      <div
        className="fixed inset-0 z-40"
        onClick={closeContextMenu}
      />

      {/* Context Menu */}
      <div
        className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 py-2 min-w-[160px]"
        style={{
          left: contextMenu.x,
          top: contextMenu.y,
        }}
      >
        <button
          className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3 text-sm transition-colors"
          onClick={() => onReply()}
        >
          ↩️ Reply
        </button>
        <button
          className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3 text-sm transition-colors"
          onClick={() => onForward()}
        >
          ↪️ Forward
        </button>
        {isOwnMessage && (
          <>
            <div className="border-t border-gray-200 my-1"></div>
            <button
              className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-3 text-sm transition-colors"
              onClick={() => onEdit(message)}
            >
              ✏️ Edit
            </button>
            <button
              className="w-full px-4 py-2 text-left hover:bg-red-50 hover:text-red-600 flex items-center gap-3 text-sm transition-colors"
              onClick={() => onDelete(message.id)}
            >
              🗑️ Delete
            </button>
          </>
        )}
      </div>
    </>
  );
};

export default ContextMenu;

