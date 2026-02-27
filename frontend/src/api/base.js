export const API_BASE = import.meta.env.VITE_BACKEND_URL || "http://127.0.0.1:8000";

export function apiUrl(path) {
  if (typeof path !== "string" || !path) return API_BASE;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

