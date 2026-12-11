import { useEffect, useState } from "react";
import { api, errorLines } from "./api";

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

  if (loading) return <p className="text-gray-600">Loading bookings...</p>;
  if (error) return <p className="text-red-700">{error}</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {message && (
        <p
          className={
            message.type === "ok"
              ? "rounded bg-green-50 p-2 text-sm text-green-700"
              : "rounded bg-red-50 p-2 text-sm text-red-700"
          }
        >
          {message.text}
        </p>
      )}

      {bookings.length === 0 && (
        <p className="text-gray-600">You have no bookings yet.</p>
      )}

      {bookings.map((booking) => {
        const event = events[booking.event];
        const started = event && new Date(event.starts_at) <= new Date();
        const cancelled = booking.status === "cancelled";

        return (
          <div key={booking.id} className="rounded-lg bg-white p-4 shadow">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  {event ? event.name : `Event #${booking.event}`}
                </h2>
                {event && (
                  <p className="text-sm text-gray-600">
                    {event.venue} · {new Date(event.starts_at).toLocaleString()}
                  </p>
                )}
                <p className="text-sm text-gray-600">
                  {booking.tickets} ticket(s) · Booked{" "}
                  {new Date(booking.booked_at).toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-teal-700">
                  ₹{booking.total_price}
                </p>
                <p
                  className={
                    cancelled
                      ? "text-sm font-medium text-red-700"
                      : "text-sm font-medium text-green-700"
                  }
                >
                  {cancelled ? "Cancelled" : "Confirmed"}
                </p>
              </div>
            </div>

            {!cancelled && !started && (
              <button
                onClick={() => handleCancel(booking.id)}
                disabled={busyId === booking.id}
                className="mt-3 rounded border border-red-300 px-3 py-1 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                {busyId === booking.id ? "Cancelling..." : "Cancel booking"}
              </button>
            )}
            {!cancelled && started && (
              <p className="mt-3 text-sm text-gray-500">
                This event has started, so it can't be cancelled.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}