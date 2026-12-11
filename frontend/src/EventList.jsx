import { useEffect, useState } from "react";
import { api, errorLines } from "./api";

function EventCard({ event, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const count = Number(tickets);
  const soldOut = event.seats_available === 0;
  const invalid =
    !Number.isInteger(count) || count < 1 || count > event.seats_available;

  async function handleBook() {
    setMessage(null);
    setLoading(true);
    try {
      await api(`/events/${event.id}/book`, {
        method: "POST",
        body: { tickets: count },
      });
      setMessage({ type: "ok", lines: [`Booked ${count} ticket(s).`] });
      onBooked();
    } catch (err) {
      setMessage({ type: "error", lines: errorLines(err) });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg bg-white p-4 shadow">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">{event.name}</h2>
          <p className="text-sm text-gray-600">
            {event.venue} · {event.category}
          </p>
          <p className="text-sm text-gray-600">
            {new Date(event.starts_at).toLocaleString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold text-teal-700">
            ₹{event.ticket_price}
          </p>
          <p className="text-sm text-gray-600">
            {soldOut ? "Sold out" : `${event.seats_available} seats left`}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <input
          type="number"
          min="1"
          value={tickets}
          onChange={(e) => setTickets(e.target.value)}
          disabled={soldOut}
          className="w-20 rounded border border-gray-300 px-2 py-1"
        />
        <button
          onClick={handleBook}
          disabled={soldOut || invalid || loading}
          className="rounded bg-teal-600 px-4 py-1.5 font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {loading ? "Booking..." : "Book"}
        </button>
      </div>

      {message && (
        <ul
          className={
            message.type === "ok"
              ? "mt-3 rounded bg-green-50 p-2 text-sm text-green-700"
              : "mt-3 rounded bg-red-50 p-2 text-sm text-red-700"
          }
        >
          {message.lines.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function EventList() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function load() {
    try {
      const data = await api("/events");
      setEvents(data);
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

  if (loading) return <p className="text-gray-600">Loading events...</p>;
  if (error) return <p className="text-red-700">{error}</p>;
  if (events.length === 0)
    return <p className="text-gray-600">No upcoming events.</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {events.map((event) => (
        <EventCard key={event.id} event={event} onBooked={load} />
      ))}
    </div>
  );
}