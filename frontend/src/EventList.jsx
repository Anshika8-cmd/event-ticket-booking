import { useEffect, useState } from "react";
import { api, errorLines } from "./api";

const EMPTY = {
  name: "",
  venue: "",
  category: "",
  date_from: "",
  date_to: "",
  min_price: "",
  max_price: "",
};

function buildQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "") params.append(key, value);
  });
  return params.toString();
}

function EventCard({ event, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const count = Number(tickets);
  const soldOut = event.seats_available === 0;
  const started = new Date(event.starts_at) <= new Date();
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

  let seatsText = `${event.seats_available} seats left`;
  if (started) seatsText = "Event started";
  else if (soldOut) seatsText = "Sold out";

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
          <p className="text-sm text-gray-600">{seatsText}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <input
          type="number"
          min="1"
          value={tickets}
          onChange={(e) => setTickets(e.target.value)}
          disabled={soldOut || started}
          className="w-20 rounded border border-gray-300 px-2 py-1"
        />
        <button
          onClick={handleBook}
          disabled={soldOut || started || invalid || loading}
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
  const [filters, setFilters] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function load(active) {
    const query = buildQuery(active);
    try {
      const data = await api(query ? `/events/search?${query}` : "/events");
      setEvents(data);
      setError(null);
    } catch (err) {
      setError(errorLines(err).join(" "));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(EMPTY);
  }, []);

  function setField(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function handleSearch(e) {
    e.preventDefault();
    setApplied(filters);
    load(filters);
  }

  function handleClear() {
    setFilters(EMPTY);
    setApplied(EMPTY);
    load(EMPTY);
  }

  const inputClass =
    "w-full rounded border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <form
        onSubmit={handleSearch}
        className="grid grid-cols-2 gap-3 rounded-lg bg-white p-4 shadow"
      >
        <input
          className={inputClass}
          placeholder="Event name"
          value={filters.name}
          onChange={(e) => setField("name", e.target.value)}
        />
        <input
          className={inputClass}
          placeholder="Venue"
          value={filters.venue}
          onChange={(e) => setField("venue", e.target.value)}
        />
        <select
          className={inputClass}
          value={filters.category}
          onChange={(e) => setField("category", e.target.value)}
        >
          <option value="">All categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <div className="grid grid-cols-2 gap-3">
          <input
            className={inputClass}
            type="number"
            min="0"
            placeholder="Min price"
            value={filters.min_price}
            onChange={(e) => setField("min_price", e.target.value)}
          />
          <input
            className={inputClass}
            type="number"
            min="0"
            placeholder="Max price"
            value={filters.max_price}
            onChange={(e) => setField("max_price", e.target.value)}
          />
        </div>
        <label className="text-sm text-gray-600">
          From
          <input
            className={inputClass}
            type="date"
            value={filters.date_from}
            onChange={(e) => setField("date_from", e.target.value)}
          />
        </label>
        <label className="text-sm text-gray-600">
          To
          <input
            className={inputClass}
            type="date"
            value={filters.date_to}
            onChange={(e) => setField("date_to", e.target.value)}
          />
        </label>
        <div className="col-span-2 flex gap-3">
          <button
            type="submit"
            className="rounded bg-teal-600 px-4 py-1.5 font-medium text-white hover:bg-teal-700"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded border border-gray-300 px-4 py-1.5 hover:bg-gray-50"
          >
            Clear
          </button>
        </div>
      </form>

      {loading && <p className="text-gray-600">Loading events...</p>}
      {error && <p className="text-red-700">{error}</p>}
      {!loading && !error && events.length === 0 && (
        <p className="text-gray-600">No events found.</p>
      )}

      {events.map((event) => (
        <EventCard key={event.id} event={event} onBooked={() => load(applied)} />
      ))}
    </div>
  );
}