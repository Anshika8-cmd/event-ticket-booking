import { useState } from "react";
import AuthForm from "./AuthForm";
import EventList from "./EventList";
import MyBookings from "./MyBookings";
import { clearSession, getToken, getUsername } from "./api";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(Boolean(getToken()));
  const [view, setView] = useState("events");

  function handleLogout() {
    clearSession();
    setLoggedIn(false);
    setView("events");
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-gray-100 p-4">
        <AuthForm onLoggedIn={() => setLoggedIn(true)} />
      </div>
    );
  }

  function tabClass(name) {
    return view === name
      ? "rounded bg-teal-600 px-3 py-1 text-white"
      : "rounded px-3 py-1 text-gray-700 hover:bg-gray-100";
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="flex items-center justify-between bg-white px-6 py-3 shadow">
        <div className="flex items-center gap-6">
          <span className="text-lg font-semibold text-teal-700">
            Event Tickets
          </span>
          <nav className="flex gap-2 text-sm">
            <button onClick={() => setView("events")} className={tabClass("events")}>
              Events
            </button>
            <button onClick={() => setView("bookings")} className={tabClass("bookings")}>
              My bookings
            </button>
          </nav>
        </div>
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
        {view === "events" ? <EventList /> : <MyBookings />}
      </main>
    </div>
  );
}