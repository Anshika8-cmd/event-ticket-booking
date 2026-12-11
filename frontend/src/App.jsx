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
      <div className="min-h-screen bg-violet-50 p-4">
        <AuthForm onLoggedIn={() => setLoggedIn(true)} />
      </div>
    );
  }

  function tabClass(name) {
    return view === name
      ? "rounded-full bg-linear-to-r from-violet-600 to-pink-500 px-4 py-1.5 font-medium text-white shadow"
      : "rounded-full px-4 py-1.5 text-violet-900/70 hover:bg-violet-100";
  }

  return (
    <div className="min-h-screen bg-violet-50">
      <header className="sticky top-0 z-10 border-b border-violet-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-6">
            <span className="bg-linear-to-r from-violet-600 to-pink-500 bg-clip-text text-xl font-extrabold text-transparent">
              🎟️ Event Tickets
            </span>
            <nav className="flex gap-1 text-sm">
              <button onClick={() => setView("events")} className={tabClass("events")}>
                Events
              </button>
              <button onClick={() => setView("bookings")} className={tabClass("bookings")}>
                My bookings
              </button>
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-violet-900/70 sm:inline">
              Hi, {getUsername()} 👋
            </span>
            <button
              onClick={handleLogout}
              className="rounded-xl border border-violet-200 px-3 py-1.5 hover:bg-violet-50"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl p-6">
        {view === "events" ? <EventList /> : <MyBookings />}
      </main>
    </div>
  );
}