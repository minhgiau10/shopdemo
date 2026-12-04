import { getSessionItem } from "@/services/session-storage";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

interface ApiOptions extends RequestInit {
  authenticated?: boolean;
}

function getAccessToken() {
  return getSessionItem("accessToken");
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { authenticated = false, headers, ...requestOptions } = options;
  const token = authenticated ? getAccessToken() : null;
  const response = await fetch(`${API_URL}${path}`, {
    ...requestOptions,
    headers: {
      ...(requestOptions.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const message = data && typeof data === "object" && "message" in data
      ? (data as { message: string | string[] }).message
      : "Yêu cầu không thành công";
    const detail = Array.isArray(message) ? message[0] : message;
    throw new Error(`${detail} (HTTP ${response.status})`);
  }

  return data as T;
}
