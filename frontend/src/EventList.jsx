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

const CATEGORIES = [
  { value: "", label: "All" },
  { value: "concert", label: "Concert" },
  { value: "conference", label: "Conference" },
  { value: "sports", label: "Sports" },
  { value: "theatre", label: "Theatre" },
];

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

function buildQuery(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "") params.append(key, value);
  });
  return params.toString();
}

function formatDate(value) {
  return new Date(value).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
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
  const look = LOOK[event.category] || LOOK.concert;
  const poster = POSTERS[event.code];

  async function handleBook() {
    setMessage(null);
    setLoading(true);
    try {
      await api(`/events/${event.id}/book`, {
        method: "POST",
        body: { tickets: count },
      });
      setMessage({ type: "ok", lines: [`Booked ${count} ticket(s). 🎉`] });
      onBooked();
    } catch (err) {
      setMessage({ type: "error", lines: errorLines(err) });
    } finally {
      setLoading(false);
    }
  }

  let seatsText = `${event.seats_available} seats left`;
  let seatsColor = "text-emerald-600";
  if (started) {
    seatsText = "Event started";
    seatsColor = "text-red-600";
  } else if (soldOut) {
    seatsText = "Sold out";
    seatsColor = "text-red-600";
  } else if (event.seats_available <= 50) {
    seatsColor = "text-amber-600";
  }

  return (
    <div className="flex overflow-hidden rounded-3xl bg-white shadow-md shadow-violet-200/60">
      <div
        className={`flex w-32 shrink-0 items-center justify-center overflow-hidden text-5xl ${look.panel}`}
      >
        {poster ? (
          <img
            src={poster}
            alt={event.name}
            className="h-full w-full object-cover"
          />
        ) : (
          look.emoji
        )}
      </div>

      <div className="flex-1 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="rounded-full bg-violet-100 px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-violet-700">
              {event.category}
            </span>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              {event.name}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              📍 {event.venue} · 🗓️ {formatDate(event.starts_at)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold text-violet-600">
              ₹{event.ticket_price}
            </p>
            <p className={`text-sm font-semibold ${seatsColor}`}>{seatsText}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <input
            type="number"
            min="1"
            value={tickets}
            onChange={(e) => setTickets(e.target.value)}
            disabled={soldOut || started}
            className="w-20 rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 disabled:opacity-50"
          />
          <button
            onClick={handleBook}
            disabled={soldOut || started || invalid || loading}
            className="rounded-xl bg-linear-to-r from-violet-600 to-pink-500 px-5 py-2 font-semibold text-white shadow-lg shadow-pink-300/50 hover:brightness-110 disabled:opacity-40 disabled:shadow-none"
          >
            {loading ? "Booking..." : "Book now"}
          </button>
        </div>

        {message && (
          <ul
            className={
              message.type === "ok"
                ? "mt-3 rounded-xl bg-emerald-50 p-2 text-sm text-emerald-700"
                : "mt-3 rounded-xl bg-red-50 p-2 text-sm text-red-700"
            }
          >
            {message.lines.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        )}
      </div>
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

  function pickCategory(value) {
    const next = { ...filters, category: value };
    setFilters(next);
    setApplied(next);
    load(next);
  }

  const inputClass =
    "w-full rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-400";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-3xl bg-linear-to-r from-violet-600 to-pink-500 p-8 text-white shadow-lg shadow-violet-300/50">
        <div>
          <h1 className="text-3xl font-extrabold">Find your next experience</h1>
          <p className="mt-1 text-white/80">
            Concerts, conferences and matches happening soon.
          </p>
        </div>
        <span className="hidden text-6xl sm:block">🎶</span>
      </div>

      <form
        onSubmit={handleSearch}
        className="rounded-3xl bg-white p-4 shadow-md shadow-violet-200/60"
      >
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <input
            className={inputClass}
            placeholder="🔍 Event name"
            value={filters.name}
            onChange={(e) => setField("name", e.target.value)}
          />
          <input
            className={inputClass}
            placeholder="📍 Venue"
            value={filters.venue}
            onChange={(e) => setField("venue", e.target.value)}
          />
          <input
            className={inputClass}
            type="number"
            min="0"
            placeholder="Min ₹"
            value={filters.min_price}
            onChange={(e) => setField("min_price", e.target.value)}
          />
          <input
            className={inputClass}
            type="number"
            min="0"
            placeholder="Max ₹"
            value={filters.max_price}
            onChange={(e) => setField("max_price", e.target.value)}
          />
          <label className="col-span-1 text-xs text-slate-500 md:col-span-2">
            From
            <input
              className={inputClass}
              type="date"
              value={filters.date_from}
              onChange={(e) => setField("date_from", e.target.value)}
            />
          </label>
          <label className="col-span-1 text-xs text-slate-500 md:col-span-2">
            To
            <input
              className={inputClass}
              type="date"
              value={filters.date_to}
              onChange={(e) => setField("date_to", e.target.value)}
            />
          </label>
        </div>
        <div className="mt-3 flex gap-3">
          <button
            type="submit"
            className="rounded-xl bg-linear-to-r from-violet-600 to-pink-500 px-5 py-2 font-semibold text-white hover:brightness-110"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-xl border border-violet-200 px-5 py-2 hover:bg-violet-50"
          >
            Clear
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => pickCategory(cat.value)}
            className={
              applied.category === cat.value
                ? "rounded-full bg-slate-900 px-4 py-1.5 text-sm font-medium text-white"
                : "rounded-full border border-violet-100 bg-white px-4 py-1.5 text-sm hover:bg-violet-50"
            }
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-slate-600">Loading events...</p>}
      {error && <p className="text-red-700">{error}</p>}
      {!loading && !error && events.length === 0 && (
        <p className="text-slate-600">No events found.</p>
      )}

      {events.map((event) => (
        <EventCard key={event.id} event={event} onBooked={() => load(applied)} />
      ))}
    </div>
  );
}