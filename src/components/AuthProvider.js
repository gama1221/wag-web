import React, { createContext, useContext, useEffect, useState } from "react";

// Auto-detect API URL based on frontend protocol
const API_BASE_URL = process.env.REACT_APP_API_URL ||
  (window.location.protocol === 'https:' ? "https://helmet-consider-bible-rent.trycloudflare.com" : "http:localhost:8080");

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(null);
  const [authError, setAuthError] = useState("");
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // Load existing session from localStorage
  useEffect(() => {
    const storedToken = window.localStorage.getItem("wag_token");
    const storedUsername = window.localStorage.getItem("wag_username");
    if (storedToken && storedUsername) {
      setToken(storedToken);
      setUsername(storedUsername);
    }
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError("");

    if (!username || !password) {
      setAuthError("Username and password are required");
      return;
    }

    try {
      if (isRegisterMode) {
        // Register user first
        const registerRes = await fetch(`${API_BASE_URL}/auth/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });

        if (!registerRes.ok) {
          const text = await registerRes.text();
          throw new Error(text || "Registration failed");
        }
        // After successful registration, fall through to login
      }

      const loginRes = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!loginRes.ok) {
        const text = await loginRes.text();
        throw new Error(text || "Login failed");
      }

      const data = await loginRes.json();
      const receivedToken = data.token;

      setToken(receivedToken);
      window.localStorage.setItem("wag_token", receivedToken);
      window.localStorage.setItem("wag_username", username);
      setPassword("");
    } catch (err) {
      setAuthError(err.message || "Authentication error");
    }
  };

  const handleLogout = () => {
    setToken(null);
    setPassword("");
    window.localStorage.removeItem("wag_token");
    window.localStorage.removeItem("wag_username");
  };

  const value = {
    username,
    setUsername,
    password,
    setPassword,
    token,
    authError,
    isRegisterMode,
    setIsRegisterMode,
    handleAuth,
    handleLogout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
