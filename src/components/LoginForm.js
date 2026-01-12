import React from "react";
import { useAuth } from "./AuthProvider";

const LoginForm = () => {
  const {
    username,
    setUsername,
    password,
    setPassword,
    authError,
    isRegisterMode,
    setIsRegisterMode,
    handleAuth,
  } = useAuth();

  return (
    <div className="w-full max-w-md">
      <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-10">
        <h1 className="text-3xl font-bold bg-gradient-to-br from-blue-500 to-purple-600 bg-clip-text text-transparent">
          Wag Messenger
        </h1>
        <p className="mt-2 mb-6 text-sm text-gray-600">
          Sign {isRegisterMode ? "up" : "in"} to start chatting securely
        </p>

        <div className="inline-flex p-1 bg-gray-100 rounded-xl mb-6">
          <button
            type="button"
            className={`px-5 py-2 rounded-lg text-sm font-medium cursor-pointer transition-all duration-200 ${
              !isRegisterMode
                ? "bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-lg"
                : "text-gray-600 hover:text-gray-800"
            }`}
            onClick={() => {
              setIsRegisterMode(false);
              // Clear any existing error when switching modes
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`px-5 py-2 rounded-lg text-sm font-medium cursor-pointer transition-all duration-200 ${
              isRegisterMode
                ? "bg-gradient-to-br from-blue-500 to-purple-600 text-white shadow-lg"
                : "text-gray-600 hover:text-gray-800"
            }`}
            onClick={() => {
              setIsRegisterMode(true);
              // Clear any existing error when switching modes
            }}
          >
            Register
          </button>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleAuth}>
          <label className="flex flex-col gap-2 text-sm text-gray-700 font-medium">
            Username
            <input
              className="rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3 focus:border-blue-400 focus:outline-none transition-colors"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>

          <label className="flex flex-col gap-2 text-sm text-gray-700 font-medium">
            Password
            <input
              className="rounded-xl border-2 border-gray-200 bg-gray-50 px-4 py-3 focus:border-blue-400 focus:outline-none transition-colors"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          {authError && <div className="text-red-500 text-sm mt-2">{authError}</div>}

          <button
            type="submit"
            className="w-full bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-xl py-3 font-medium hover:shadow-lg transition-all duration-200"
          >
            {isRegisterMode ? "Create account & Sign in" : "Sign in"}
          </button>
        </form>

        <div className="text-center text-sm text-gray-500 mt-6">
          Use a simple username like <b>admin</b> or create a new one.
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
