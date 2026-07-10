import { env } from "../../env";

/**
 * The typed API client. Components must call this instead of `fetch` directly
 * (enforced by the `no-fetch-in-components` policy). Centralizes base URL,
 * error handling, and — where needed — auth headers.
 */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(new URL(path, env.VITE_API_BASE_URL));
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return (await res.json()) as T;
}
