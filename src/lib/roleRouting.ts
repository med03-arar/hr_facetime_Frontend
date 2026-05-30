export type NormalizedRole = "RH" | "ADMIN" | "EMPLOYEE";

const RH_ALIASES = new Set(["RH", "HR"]);

export function normalizeUserRole(rawRole?: string | null): NormalizedRole {
  const role = (rawRole ?? "").trim().toUpperCase();

  if (role === "ADMIN") {
    return "ADMIN";
  }

  if (RH_ALIASES.has(role)) {
    return "RH";
  }

  return "EMPLOYEE";
}

export function getDashboardPathByRole(rawRole?: string | null): string {
  const role = normalizeUserRole(rawRole);

  if (role === "RH") {
    return "/dashboard-rh";
  }

  if (role === "ADMIN") {
    return "/dashboard-admin";
  }

  // For regular employees, redirect to their personal profile page after login
  return "/dashboard-employees/mon-profil";
}
