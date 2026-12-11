import { useState } from "react";
import AuthForm from "./AuthForm";
import { clearSession, getToken, getUsername } from "./api";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(getToken()));

  function handleLogout() {
    clearSession();
    setLoggedIn(false);
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-gray-100 p-4">
        <AuthForm onLoggedIn={() => setLoggedIn(true)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="flex items-center justify-between bg-white px-6 py-3 shadow">
        <span className="text-lg font-semibold text-teal-700">
          Event Tickets
        </span>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-600">Hi, {getUsername()}</span>
          <button
            onClick={handleLogout}
            className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-50"
          >
            Log out
          </button>
        </div>
      </header>
      <main className="p-6">
        <p className="text-gray-600">Events will show up here next.</p>
      </main>
    </div>
  );
}