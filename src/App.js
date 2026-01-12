import React from "react";
import Chat from "./Chat";
import { AuthProvider, useAuth } from "./components/AuthProvider";
import LoginScreen from "./components/LoginScreen";

const AppContent = () => {
  const { token, username, handleLogout } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600">                                            
      {!token ? (
        <LoginScreen />
      ) : (                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   
        <Chat username={username} token={token} onLogout={handleLogout} />
      )}
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
