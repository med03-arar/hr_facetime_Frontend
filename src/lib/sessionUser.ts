const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const USERS_API_BASE = process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;

export type SessionUser = {
  id?: number;
  user_id?: number;
  employee_id?: number;
  email?: string;
  role?: string;
  nom_complet?: string;
  full_name?: string;
  name?: string;
  dept?: string;
  work_mode?: "ONSITE" | "TELEWORK" | "HYBRID";
};

export function authHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};

  const token = localStorage.getItem("access_token");

  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getStoredUser(): SessionUser | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem("current_user") || localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getStoredUserId(): number | null {
  const user = getStoredUser();

  const id = user?.id || user?.user_id || user?.employee_id;

  return id ? Number(id) : null;
}

export async function resolveCurrentEmployee(): Promise<SessionUser | null> {
  const existing = getStoredUser();

  if (!existing) return null;

  const existingId = existing.id || existing.user_id || existing.employee_id;

  if (existingId) {
    return {
      ...existing,
      id: Number(existingId),
      work_mode: existing.work_mode || "ONSITE",
    };
  }

  if (!existing.email) return existing;

  const res = await fetch(`${USERS_API_BASE}/`, {
    headers: authHeaders(),
  });

  if (!res.ok) return existing;

  const users = await res.json();

  if (!Array.isArray(users)) return existing;

  const match = users.find(
    (u: SessionUser) =>
      u.email?.toLowerCase() === existing.email?.toLowerCase(),
  );

  if (!match) return existing;

  const fullUser = {
    ...existing,
    ...match,
    id: Number(match.id),
    work_mode: match.work_mode || existing.work_mode || "ONSITE",
  };

  localStorage.setItem("user", JSON.stringify(fullUser));
  localStorage.setItem("current_user", JSON.stringify(fullUser));

  return fullUser;
}
