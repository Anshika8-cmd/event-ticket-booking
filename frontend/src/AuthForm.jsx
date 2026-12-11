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
    "w-full rounded border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500";

  return (
    <div className="mx-auto mt-16 max-w-sm rounded-lg bg-white p-6 shadow">
      <h1 className="mb-4 text-2xl font-semibold text-gray-800">
        {isRegister ? "Create account" : "Log in"}
      </h1>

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
          <ul className="rounded bg-red-50 p-2 text-sm text-red-700">
            {errors.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-teal-600 py-2 font-medium text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {loading ? "Please wait..." : isRegister ? "Register" : "Log in"}
        </button>
      </form>

      <button
        onClick={switchMode}
        className="mt-4 text-sm text-teal-700 hover:underline"
      >
        {isRegister
          ? "Already have an account? Log in"
          : "New here? Create an account"}
      </button>
    </div>
  );
}