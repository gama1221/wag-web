import React from "react";
import LoginForm from "./LoginForm";

const LoginScreen = () => {
  return (
    <div className="min-h-screen flex items-center justify-center p-5 bg-gradient-to-br from-blue-500 to-purple-600 text-gray-900">
      <LoginForm />
    </div>
  );
};

export default LoginScreen;
