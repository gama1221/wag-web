import React from "react";
import ChatContainer from "./components/ChatContainer";

export const API_BASE_URL = process.env.REACT_APP_API_URL ||
  (window.location.protocol === 'https:'
    ? "https://helmet-consider-bible-rent.trycloudflare.com/"
    : "http://localhost:8080");

const Chat = ({ username, token, onLogout }) => {
  return <ChatContainer username={username} token={token} onLogout={onLogout} />;
};

export default Chat;