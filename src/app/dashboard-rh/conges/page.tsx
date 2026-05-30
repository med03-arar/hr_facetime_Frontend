"use client";

import SubscriptionLock from "@/components/subscription/SubscriptionLock";
import { useEffect, useState } from "react";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const LEAVES_API_BASE =
  process.env.NEXT_PUBLIC_LEAVES_API_BASE ?? `${API_ORIGIN}/api/v1/leaves`;
const USERS_API_BASE =
  process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;

// ─── Types ────────────────────────────────────────────────────────────────────

type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

type LeaveType = "ANNUAL" | "SICK" | "UNPAID" | "MATERNITY" | "OTHER";

type Conge = {
  id: string | number;
  employee_id: string | number;
  employee_name?: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  days: number;
  status: LeaveStatus;
  reason?: string;
  created_at?: string;
};

type StoredConge = {
  id?: string | number;
  employee_id?: string | number;
  employee_name?: string;
  nom_employe?: string;
  leave_type?: string;
  type?: string;
  type_conge?: string;
  start_date?: string;
  date_debut?: string;
  end_date?: string;
  date_fin?: string;
  days?: number;
  jours?: number;
  status?: string;
  statut?: string;
  reason?: string;
  motif?: string;
  created_at?: string;
  date_demande?: string;
  requested_at?: string;
};

type StoredUser = {
  id?: string | number;
  email?: string;
  role?: string;
  nom_entreprise?: string;
};

type StoredEmployee = {
  id?: string | number;
  nom_complet?: string;
  full_name?: string;
  employee_name?: string;
  name?: string;
  prenom?: string;
  first_name?: string;
  nom?: string;
  last_name?: string;
  user_id?: string | number;
};

// ─── Default / seed data (shown when API is unreachable) ──────────────────────

const defaultConges: Conge[] = [
  {
    id: 1,
    employee_id: 1,
    employee_name: "Ahmed Bennani",
    leave_type: "ANNUAL",
    start_date: "2026-03-15",
    end_date: "2026-03-25",
    days: 11,
    status: "PENDING",
    reason: "Congé annuel",
  },
  {
    id: 2,
    employee_id: 2,
    employee_name: "Fatima Zahra",
    leave_type: "OTHER",
    start_date: "2026-02-28",
    end_date: "2026-02-28",
    days: 1,
    status: "PENDING",
    reason: "Rendez-vous personnel",
  },
  {
    id: 3,
    employee_id: 3,
    employee_name: "Youssef Alami",
    leave_type: "ANNUAL",
    start_date: "2026-04-01",
    end_date: "2026-04-10",
    days: 10,
    status: "APPROVED",
    reason: "Congé annuel",
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizeLeaveType(raw?: string | null): LeaveType {
  const value = (raw ?? "").trim().toUpperCase();
  if (value === "ANNUAL" || value === "SICK" || value === "UNPAID" || value === "MATERNITY" || value === "OTHER") {
    return value;
  }
  return "OTHER";
}

function normalizeStatus(raw?: string | null): LeaveStatus {
  const value = (raw ?? "").trim().toUpperCase();
  if (value === "APPROVED" || value === "REJECTED" || value === "PENDING") {
    return value;
  }
  return "PENDING";
}

function normalizeEmployeeName(raw?: StoredEmployee | null): string {
  if (!raw) return "";
  return (
    raw.nom_complet ??
    raw.full_name ??
    raw.employee_name ??
    raw.name ??
    [raw.prenom ?? raw.first_name, raw.nom ?? raw.last_name].filter(Boolean).join(" ").trim()
  );
}

async function loadEmployeeNameMap(companyName: string): Promise<Map<string, string>> {
  try {
    const params = new URLSearchParams({
      nom_entreprise: companyName,
      role: "EMPLOYEE",
    });

    const response = await fetch(`${USERS_API_BASE}/?${params.toString()}`, {
      headers: getAuthHeaders(),
    });

    if (!response.ok) return new Map();

    const raw = await response.json();
    const users: StoredUser[] = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.results)
      ? raw.results
      : Array.isArray(raw?.items)
      ? raw.items
      : Array.isArray(raw?.data)
      ? raw.data
      : [];

    const entries = await Promise.all(
      users
        .filter((user) => user.id != null)
        .map(async (user): Promise<[string, string] | null> => {
          const employeeResponse = await fetch(`${USERS_API_BASE}/${user.id}`, {
            headers: getAuthHeaders(),
          });

          if (!employeeResponse.ok) return null;

          const employee = (await employeeResponse.json()) as StoredEmployee;
          const name = normalizeEmployeeName(employee);
          return name ? [String(employee.id ?? user.id), name] : null;
        }),
    );

    return new Map(entries.filter((entry): entry is [string, string] => entry !== null));
  } catch {
    return new Map();
  }
}

function normaliseConge(raw: StoredConge): Conge {
  const startDate = raw.start_date ?? raw.date_debut ?? "";
  const endDate = raw.end_date ?? raw.date_fin ?? "";
  const diffMs = new Date(endDate).getTime() - new Date(startDate).getTime();
  const days = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)) + 1);

  return {
    id: raw.id ?? Math.random(),
    employee_id: raw.employee_id ?? "—",
    employee_name: raw.employee_name ?? raw.nom_employe ?? "—",
    leave_type: normalizeLeaveType(raw.leave_type ?? raw.type),
    start_date: startDate,
    end_date: endDate,
    days: raw.days ?? raw.jours ?? days,
    status: normalizeStatus(raw.status ?? raw.statut),
    reason: raw.reason ?? raw.motif ?? "",
    created_at: raw.created_at ?? raw.date_demande ?? raw.requested_at ?? "",
  };
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getCurrentCompanyName(): string {
  if (typeof window === "undefined") return "";

  try {
    const currentUser = JSON.parse(localStorage.getItem("current_user") ?? "null") as StoredUser | null;
    const user = JSON.parse(localStorage.getItem("user") ?? "null") as StoredUser | null;
    return currentUser?.nom_entreprise ?? user?.nom_entreprise ?? "";
  } catch {
    return "";
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: LeaveStatus }) {
  const map: Record<LeaveStatus, { label: string; className: string }> = {
    PENDING: {
      label: "En Attente",
      className:
        "bg-amber-50 text-amber-700 border border-amber-200",
    },
    APPROVED: {
      label: "Approuvée",
      className:
        "bg-emerald-50 text-emerald-700 border border-emerald-200",
    },
    REJECTED: {
      label: "Refusée",
      className: "bg-rose-50 text-rose-700 border border-rose-200",
    },
  };

  const { label, className } = map[status];

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${className}`}
    >
      {label}
    </span>
  );
}

function ApproveIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function RejectIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GestionCongesPage() {
  const [conges, setConges] = useState<Conge[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | number | null>(null);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // ── Load ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const companyName = getCurrentCompanyName();
        const [response, employeeMap] = await Promise.all([
          fetch(`${LEAVES_API_BASE}/`, {
            headers: getAuthHeaders(),
          }),
          loadEmployeeNameMap(companyName),
        ]);

        if (!response.ok) throw new Error("API unavailable");

        const raw = await response.json();
        const records: StoredConge[] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.results)
          ? raw.results
          : Array.isArray(raw?.items)
          ? raw.items
          : Array.isArray(raw?.data)
          ? raw.data
          : [];

        const allowedEmployeeIds = new Set(employeeMap.keys());

        setConges(
          records
            .filter((record) => allowedEmployeeIds.has(String(record.employee_id ?? "")))
            .map((record) =>
              normaliseConge({
                ...record,
                employee_name:
                  record.employee_name ??
                  record.nom_employe ??
                  (record.employee_id != null ? employeeMap.get(String(record.employee_id)) : undefined),
              }),
            ),
        );
      } catch {
        // Fallback to seed data when the API is not reachable
        setConges([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // ── Approve / Reject ──────────────────────────────────────────────────────

  const handleDecision = async (
    id: string | number,
    decision: "APPROVED" | "REJECTED"
  ) => {
    setActionLoading(id);
    setStatus(null);

    try {
      await fetch(`${LEAVES_API_BASE}/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ status: decision }),
      });
    } catch {
      // Keep local update even if API fails
    }

    setConges((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: decision } : c))
    );

    const label = decision === "APPROVED" ? "approuvée" : "refusée";
    const name = conges.find((c) => c.id === id)?.employee_name ?? "";
    setStatus({
      type: "success",
      message: `La demande de ${name} a été ${label} avec succès.`,
    });

    setActionLoading(null);
  };

  // ── Stats ─────────────────────────────────────────────────────────────────

  const pending = conges.filter((c) => c.status === "PENDING").length;
  const approved = conges.filter((c) => c.status === "APPROVED").length;
  const rejected = conges.filter((c) => c.status === "REJECTED").length;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <SubscriptionLock>
    <main className="flex-1 bg-[#f6f7fb] min-h-screen px-6 py-6 md:px-10">
      <div className="max-w-6xl mx-auto">

        {/* ── Header card (same pattern as MonProfilPage banner) ── */}
        <section className="mt-4 rounded-3xl overflow-hidden bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-slate-200/70">

          {/* Gradient banner */}
          <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-8 py-8 md:px-10 md:py-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 text-white">
              <div>
                <h1 className="text-3xl font-extrabold leading-tight">
                  Gestion des Congés
                </h1>
                <p className="mt-2 text-white/80 text-sm">
                  Validez ou refusez les demandes de congés des employés
                </p>
              </div>

              {/* Stats pills */}
              <div className="flex flex-wrap gap-3">
                {[
                  { label: "En attente", count: pending, color: "bg-amber-400/20 text-amber-100 border-amber-300/30" },
                  { label: "Approuvées", count: approved, color: "bg-emerald-400/20 text-emerald-100 border-emerald-300/30" },
                  { label: "Refusées", count: rejected, color: "bg-rose-400/20 text-rose-100 border-rose-300/30" },
                ].map(({ label, count, color }) => (
                  <div
                    key={label}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold backdrop-blur-sm ${color}`}
                  >
                    <span className="text-lg font-extrabold">{count}</span>
                    <span className="font-normal opacity-90">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Body ── */}
          <div className="px-6 py-6 md:px-8 md:py-8">

            {/* Status message */}
            {status && (
              <div
                className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
                  status.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}
              >
                {status.message}
              </div>
            )}

            {/* Loading state */}
            {loading ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-slate-500 text-sm">
                Chargement des demandes de congés...
              </div>
            ) : (

              /* ── Table ── */
              <div className="overflow-x-auto rounded-2xl border border-slate-200/70">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {["Employé", "Type", "Période", "Jours", "Statut", "Actions"].map(
                        (col) => (
                          <th
                            key={col}
                            className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-widest text-slate-500"
                          >
                            {col}
                          </th>
                        )
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {conges.map((conge, idx) => (
                      <tr
                        key={conge.id}
                        className={`border-b border-slate-100 transition-colors hover:bg-slate-50/60 ${
                          idx === conges.length - 1 ? "border-b-0" : ""
                        }`}
                      >
                        {/* Employé */}
                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {conge.employee_name}
                        </td>

                        {/* Type */}
                        <td className="px-5 py-4 text-slate-500">
                          {conge.leave_type}
                        </td>

                        {/* Période */}
                        <td className="px-5 py-4 tabular-nums text-slate-700">
                          {formatDate(conge.start_date)}
                          <span className="mx-2 text-slate-400">→</span>
                          {formatDate(conge.end_date)}
                        </td>

                        {/* Jours */}
                        <td className="px-5 py-4 font-semibold tabular-nums text-slate-800">
                          {conge.days}
                        </td>

                        {/* Statut */}
                        <td className="px-5 py-4">
                          <StatusBadge status={conge.status} />
                        </td>

                        {/* Actions */}
                        {conge.status === "PENDING" && (
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={actionLoading === conge.id}
                                onClick={() => handleDecision(conge.id, "APPROVED")}
                                title="Approuver"
                                className="inline-flex items-center justify-center rounded-xl bg-emerald-50 p-2 text-emerald-600 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <ApproveIcon />
                              </button>
                              <button
                                type="button"
                                disabled={actionLoading === conge.id}
                                onClick={() => handleDecision(conge.id, "REJECTED")}
                                title="Refuser"
                                className="inline-flex items-center justify-center rounded-xl bg-rose-50 p-2 text-rose-500 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <RejectIcon />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}

                    {conges.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-10 text-center text-slate-400"
                        >
                          Aucune demande de congé trouvée.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
    </SubscriptionLock>
  );
}