const BASE = import.meta.env.VITE_API_URL;

export function getToken() {
  return localStorage.getItem("access");
}

export function getUsername() {
  return localStorage.getItem("username");
}

export function saveSession(access, username) {
  localStorage.setItem("access", access);
  localStorage.setItem("username", username);
}

export function clearSession() {
  localStorage.removeItem("access");
  localStorage.removeItem("username");
}

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // some responses (like 204) have no body
  }

  if (!res.ok) {
    const err = new Error("Request failed");
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function errorLines(err) {
  const data = err.data;
  if (!data) return ["Could not reach the server."];
  if (data.detail) return [data.detail];
  const lines = [];
  for (const [field, messages] of Object.entries(data)) {
    const list = Array.isArray(messages) ? messages : [messages];
    list.forEach((m) =>
      lines.push(field === "non_field_errors" ? m : `${field}: ${m}`)
    );
  }
  return lines.length ? lines : ["Something went wrong."];
}