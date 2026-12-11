import { useEffect, useState } from "react";
import { api, errorLines } from "./api";

const LOOK = {
  concert: {
    emoji: "🎸",
    panel: "bg-linear-to-br from-violet-600 to-pink-500",
  },
  conference: {
    emoji: "💡",
    panel: "bg-linear-to-br from-emerald-600 to-lime-500",
  },
  sports: {
    emoji: "⚽",
    panel: "bg-linear-to-br from-orange-500 to-yellow-400",
  },
  theatre: {
    emoji: "🎭",
    panel: "bg-linear-to-br from-rose-600 to-red-400",
  },
};

const POSTERS = {
  "SEED-001": "/posters/rock-night.png",
  "SEED-002": "/posters/tech-summit.avif",
  "SEED-003": "/posters/city-derby.jpg",
  "SEED-004": "/posters/hamlet.png",
  "SEED-005": "/posters/jazz.jpg",
};

function formatDate(value) {
  return new Date(value).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [events, setEvents] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [busyId, setBusyId] = useState(null);

  async function load() {
    try {
      const [bookingData, eventData] = await Promise.all([
        api("/bookings/me"),
        api("/events/search"),
      ]);
      const byId = {};
      eventData.forEach((e) => {
        byId[e.id] = e;
      });
      setEvents(byId);
      setBookings(bookingData);
      setError(null);
    } catch (err) {
      setError(errorLines(err).join(" "));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCancel(id) {
    setMessage(null);
    setBusyId(id);
    try {
      await api(`/bookings/${id}/cancel`, { method: "POST" });
      setMessage({ type: "ok", text: "Booking cancelled. Seats returned." });
      await load();
    } catch (err) {
      setMessage({ type: "error", text: errorLines(err).join(" ") });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p className="text-slate-600">Loading bookings...</p>;
  if (error) return <p className="text-red-700">{error}</p>;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-linear-to-r from-violet-600 to-pink-500 p-8 text-white shadow-lg shadow-violet-300/50">
        <h1 className="text-3xl font-extrabold">My bookings</h1>
        <p className="mt-1 text-white/80">
          Your tickets, all in one place. Cancel any time before the event starts.
        </p>
      </div>

      {message && (
        <p
          className={
            message.type === "ok"
              ? "rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700"
              : "rounded-xl bg-red-50 p-3 text-sm text-red-700"
          }
        >
          {message.text}
        </p>
      )}

      {bookings.length === 0 && (
        <div className="rounded-3xl bg-white p-8 text-center shadow-md shadow-violet-200/60">
          <div className="text-4xl">🎟️</div>
          <p className="mt-2 text-slate-600">You have no bookings yet.</p>
        </div>
      )}

      {bookings.map((booking) => {
        const event = events[booking.event];
        const started = event && new Date(event.starts_at) <= new Date();
        const cancelled = booking.status === "cancelled";
        const look = (event && LOOK[event.category]) || LOOK.concert;
        const poster = event ? POSTERS[event.code] : null;

        return (
          <div
            key={booking.id}
            className="flex overflow-hidden rounded-3xl bg-white shadow-md shadow-violet-200/60"
          >
            <div
              className={`flex w-28 shrink-0 items-center justify-center overflow-hidden text-4xl ${
                cancelled ? "bg-slate-300" : look.panel
              }`}
            >
              {poster ? (
                <img
                  src={poster}
                  alt={event.name}
                  className={`h-full w-full object-cover ${
                    cancelled ? "grayscale" : ""
                  }`}
                />
              ) : (
                <span className={cancelled ? "grayscale" : ""}>
                  {look.emoji}
                </span>
              )}
            </div>

            <div className="flex-1 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {event ? event.name : `Event #${booking.event}`}
                  </h2>
                  {event && (
                    <p className="mt-1 text-sm text-slate-500">
                      📍 {event.venue} · 🗓️ {formatDate(event.starts_at)}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-slate-500">
                    🎟️ {booking.tickets} ticket(s) · Booked{" "}
                    {formatDate(booking.booked_at)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-violet-600">
                    ₹{booking.total_price}
                  </p>
                  <span
                    className={
                      cancelled
                        ? "mt-1 inline-block rounded-full bg-red-100 px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-red-700"
                        : "mt-1 inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-emerald-700"
                    }
                  >
                    {cancelled ? "Cancelled" : "Confirmed"}
                  </span>
                </div>
              </div>

              {!cancelled && !started && (
                <button
                  onClick={() => handleCancel(booking.id)}
                  disabled={busyId === booking.id}
                  className="mt-4 rounded-xl border border-red-200 px-4 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  {busyId === booking.id ? "Cancelling..." : "Cancel booking"}
                </button>
              )}
              {!cancelled && started && (
                <p className="mt-4 text-sm text-slate-500">
                  This event has started, so it can't be cancelled.
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}