/**
 * client.js — one small function that every API call goes through.
 *
 * - adds the login token to every request
 * - turns JSON responses into JS objects
 * - throws a readable error if the server says no
 */
const API_URL = import.meta.env.VITE_API_URL || ""; // "" = same address (dev proxy)
const TOKEN_KEY = "sukoon.token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function request(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // FastAPI sends {"detail": "message"} or a list of validation errors
    const detail = data?.detail;
    const message = Array.isArray(detail) ? detail[0]?.msg : detail;
    throw new ApiError(res.status, message || "Something went wrong");
  }
  return data;
}

/** WebSocket address for video calls, e.g. ws://localhost:5173/api/ws?token=... */
export function websocketUrl() {
  const base = API_URL || window.location.origin;
  return `${base.replace(/^http/, "ws")}/api/ws?token=${encodeURIComponent(getToken())}`;
}
