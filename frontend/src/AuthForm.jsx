import { useState } from "react";
import { api, errorLines, saveSession } from "./api";

export default function AuthForm({ onLoggedIn }) {
  const [mode, setMode] = useState("login");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors([]);
    setLoading(true);
    try {
      if (isRegister) {
        await api("/auth/register", {
          method: "POST",
          body: { username, email, password },
        });
      }
      const tokens = await api("/auth/login", {
        method: "POST",
        body: { username, password },
      });
      saveSession(tokens.access, username);
      onLoggedIn();
    } catch (err) {
      setErrors(errorLines(err));
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setMode(isRegister ? "login" : "register");
    setErrors([]);
  }

  const inputClass =
    "w-full rounded-xl border border-violet-100 bg-violet-50 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-400";

  return (
    <div className="mx-auto mt-10 max-w-md">
      <div className="mb-6 rounded-3xl bg-linear-to-r from-violet-600 to-pink-500 p-8 text-center text-white shadow-lg shadow-violet-300/50">
        <div className="text-5xl">🎟️</div>
        <h1 className="mt-2 text-3xl font-extrabold">Event Tickets</h1>
        <p className="mt-1 text-white/80">
          Concerts, conferences and matches happening soon.
        </p>
      </div>

      <div className="rounded-3xl bg-white p-6 shadow-md shadow-violet-200/60">
        <h2 className="mb-4 text-2xl font-bold text-slate-900">
          {isRegister ? "Create your account" : "Welcome back 👋"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className={inputClass}
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          {isRegister && (
            <input
              className={inputClass}
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
          <input
            className={inputClass}
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {errors.length > 0 && (
            <ul className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {errors.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-linear-to-r from-violet-600 to-pink-500 py-2.5 font-semibold text-white shadow-lg shadow-pink-300/50 hover:brightness-110 disabled:opacity-50 disabled:shadow-none"
          >
            {loading ? "Please wait..." : isRegister ? "Register" : "Log in"}
          </button>
        </form>

        <button
          onClick={switchMode}
          className="mt-4 text-sm font-medium text-violet-700 hover:underline"
        >
          {isRegister
            ? "Already have an account? Log in"
            : "New here? Create an account"}
        </button>
      </div>
    </div>
  );
}