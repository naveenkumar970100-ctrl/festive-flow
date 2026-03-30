// If VITE_API_URL is localhost but we're being accessed from another device,
// dynamically use the current host so API calls work on any device on the network.
const envUrl = (import.meta as any).env?.VITE_API_URL || "http://localhost:5000";

function resolveApiUrl(): string {
  try {
    const env = new URL(envUrl);
    const current = window.location;
    // If the env points to localhost but we're on a different host, swap the host
    if (
      (env.hostname === "localhost" || env.hostname === "127.0.0.1") &&
      current.hostname !== "localhost" &&
      current.hostname !== "127.0.0.1"
    ) {
      return `${current.protocol}//${current.hostname}:${env.port}`;
    }
  } catch {
    // ignore
  }
  return envUrl;
}

export const API_URL = resolveApiUrl();
