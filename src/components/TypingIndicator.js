import React from "react";

const TypingIndicator = () => {
  return (
    <span className="text-blue-600 italic flex items-center gap-1">
      <span className="inline-flex gap-1 items-center">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce"></span>
        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce" style={{animationDelay: '0.1s'}}></span>
        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-bounce" style={{animationDelay: '0.2s'}}></span>
      </span>
      typing...
    </span>
  );
};

export default TypingIndicator;
