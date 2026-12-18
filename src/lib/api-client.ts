"use client";

let cachedToken: string | null = null;
let cachedAt = 0;
const TOKEN_TTL_MS = 13 * 60 * 1000; // Refresh proactively before 15m expiry

export function clearCachedJwt() {
  cachedToken = null;
  cachedAt = 0;
}

async function fetchFreshJwt(): Promise<string> {
  const res = await fetch("/api/auth/get-jwt", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (res.status === 401) {
    clearCachedJwt();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.assign(
        `/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`
      );
    }
    throw new Error("Session expired. Please log in again.");
  }

  const data = await res.json();
  if (!res.ok || !data?.token) {
    throw new Error(data?.message || "Failed to obtain API token.");
  }

  cachedToken = data.token;
  cachedAt = Date.now();
  return data.token;
}

async function getValidJwt(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedToken && Date.now() - cachedAt < TOKEN_TTL_MS) {
    return cachedToken;
  }
  return fetchFreshJwt();
}

export interface ApiFetchOptions extends RequestInit {
  auth?: boolean;
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000/api";
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${baseUrl.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;

  const { auth = true, headers: customHeaders, ...rest } = options;

  const buildHeaders = async (forceRefresh = false): Promise<HeadersInit> => {
    const h: Record<string, string> = {
      "Content-Type": "application/json",
      ...(customHeaders as Record<string, string>),
    };
    if (auth) {
      const token = await getValidJwt(forceRefresh);
      h.Authorization = `Bearer ${token}`;
    }
    return h;
  };

  let response = await fetch(url, {
    ...rest,
    headers: await buildHeaders(false),
  });

  // On 401 for authenticated calls, attempt one silent JWT refresh from BetterAuth session
  if (auth && response.status === 401) {
    clearCachedJwt();
    response = await fetch(url, {
      ...rest,
      headers: await buildHeaders(true),
    });
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.message || `Request failed (${response.status})`);
  }

  return payload as T;
}
