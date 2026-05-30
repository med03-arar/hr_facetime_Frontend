const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const SUBSCRIPTION_API_BASE =
  process.env.NEXT_PUBLIC_SUBSCRIPTION_API_BASE ?? `${API_ORIGIN}/api/v1/subscription`;

export type SubscriptionState = {
  allowed: boolean;
  company?: string;
  payment_status?: "UNPAID" | "PENDING" | "PAID" | "REJECTED";
  subscription_status?: "TRIAL" | "ACTIVE" | "EXPIRED" | "SUSPENDED";
  subscription_expires_at?: string | null;
  message?: string;
};

function authHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchMySubscription(): Promise<SubscriptionState | null> {
  try {
    const res = await fetch(`${SUBSCRIPTION_API_BASE}/me`, {
      headers: authHeaders(),
    });

    if (!res.ok) return null;

    return (await res.json()) as SubscriptionState;
  } catch (err) {
    // Network or other fetch-related error: don't throw to avoid crashing the UI
    // Return null so callers treat subscription as unavailable/restricted.
    // eslint-disable-next-line no-console
    console.warn("fetchMySubscription failed:", err);
    return null;
  }
}
