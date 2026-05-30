"use client";

import { useEffect, useState, useMemo } from "react";
import { useApp } from "@/context/AppContext";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const ATTENDANCE_API_BASE =
  process.env.NEXT_PUBLIC_ATTENDANCE_API_BASE ?? `${API_ORIGIN}/api/v1/attendance`;
const USERS_API_BASE =
  process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;

// ─── Types ────────────────────────────────────────────────────────────────────

type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "HALF_DAY";

type AttendanceRecord = {
  id: string | number;
  employee_id: string | number;
  employee_name: string;
  initials: string;
  department: string;
  work_mode: string;
  date: string;
  check_in: string;
  check_out: string;
  work_hours: string;
  status: AttendanceStatus;
};

type StoredAttendance = {
  id?: string | number;
  employee_id?: string | number;
  employee_name?: string;
  nom_employe?: string;
  department?: string;
  departement?: string;
  work_mode?: "ONSITE" | "TELEWORK" | "HYBRID" | string;
  date?: string;
  check_in?: string;
  heure_arrivee?: string;
  check_out?: string;
  heure_depart?: string;
  action?: string;
  work_hours?: string;
  heures_travaillees?: string;
  status?: string;
  statut?: string;
  created_at?: string;
};

type StoredUser = {
  id?: string | number;
  nom_entreprise?: string;
  role?: string;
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
  department?: string;
  departement?: string;
};

// ─── Seed data ────────────────────────────────────────────────────────────────

const defaultRecords: AttendanceRecord[] = [
  { id: 1, employee_id: 1, employee_name: "Sarah Johnson", initials: "SJ", department: "Engineering", work_mode: "ONSITE", date: "2026-01-10", check_in: "08:45 AM", check_out: "05:30 PM", work_hours: "8h 45m", status: "PRESENT" },
  { id: 2, employee_id: 2, employee_name: "Michael Chen", initials: "MC", department: "Sales", work_mode: "HYBRID", date: "2026-01-10", check_in: "09:15 AM", check_out: "06:00 PM", work_hours: "8h 45m", status: "LATE" },
  { id: 3, employee_id: 3, employee_name: "Emma Williams", initials: "EW", department: "Marketing", work_mode: "TELEWORK", date: "2026-01-10", check_in: "09:30 AM", check_out: "05:45 PM", work_hours: "8h 15m", status: "PRESENT" },
  { id: 4, employee_id: 4, employee_name: "James Martin", initials: "JM", department: "HR", work_mode: "ONSITE", date: "2026-01-10", check_in: "—", check_out: "—", work_hours: "0h", status: "ABSENT" },
  { id: 5, employee_id: 5, employee_name: "Lina Dupont", initials: "LD", department: "Finance", work_mode: "HYBRID", date: "2026-01-10", check_in: "08:00 AM", check_out: "01:00 PM", work_hours: "5h 00m", status: "HALF_DAY" },
  { id: 6, employee_id: 6, employee_name: "Omar Idrissi", initials: "OI", department: "Engineering", work_mode: "ONSITE", date: "2026-01-10", check_in: "08:30 AM", check_out: "05:30 PM", work_hours: "9h 00m", status: "PRESENT" },
  { id: 7, employee_id: 7, employee_name: "Nadia Benali", initials: "NB", department: "Sales", work_mode: "HYBRID", date: "2026-01-10", check_in: "08:55 AM", check_out: "06:10 PM", work_hours: "9h 15m", status: "PRESENT" },
  { id: 8, employee_id: 8, employee_name: "Karim Tazi", initials: "KT", department: "Marketing", work_mode: "TELEWORK", date: "2026-01-10", check_in: "09:20 AM", check_out: "05:50 PM", work_hours: "8h 30m", status: "LATE" },
  { id: 9, employee_id: 9, employee_name: "Yasmine El Fassi", initials: "YF", department: "Finance", work_mode: "ONSITE", date: "2026-01-10", check_in: "08:40 AM", check_out: "05:40 PM", work_hours: "9h 00m", status: "PRESENT" },
  { id: 10, employee_id: 10, employee_name: "Anas Chraibi", initials: "AC", department: "HR", work_mode: "ONSITE", date: "2026-01-10", check_in: "08:00 AM", check_out: "05:00 PM", work_hours: "9h 00m", status: "PRESENT" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizeStatus(raw?: string | null): AttendanceStatus {
  const v = (raw ?? "").trim().toUpperCase();
  if (v === "PRESENT" || v === "ABSENT" || v === "LATE" || v === "HALF_DAY") return v;
  return "PRESENT";
}

function getInitials(name: string): string {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

function normalizeEmployeeName(raw?: StoredEmployee | null): string {
  if (!raw) return "";
  return (
    raw.nom_complet ?? raw.full_name ?? raw.employee_name ?? raw.name ??
    [raw.prenom ?? raw.first_name, raw.nom ?? raw.last_name].filter(Boolean).join(" ").trim()
  );
}

async function loadEmployeeMap(companyName: string): Promise<Map<string, StoredEmployee>> {
  try {
    const params = new URLSearchParams({ nom_entreprise: companyName, role: "EMPLOYEE" });
    const response = await fetch(`${USERS_API_BASE}/?${params.toString()}`, { headers: getAuthHeaders() });
    if (!response.ok) return new Map();
    const raw = await response.json();
    const users: StoredUser[] = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];

    const entries = await Promise.all(
      users.filter((u) => u.id != null).map(async (u): Promise<[string, StoredEmployee] | null> => {
        const res = await fetch(`${USERS_API_BASE}/${u.id}`, { headers: getAuthHeaders() });
        if (!res.ok) return null;
        const emp = (await res.json()) as StoredEmployee;
        return emp.id != null ? [String(emp.id), emp] : null;
      })
    );
    return new Map(entries.filter((e): e is [string, StoredEmployee] => e !== null));
  } catch {
    return new Map();
  }
}

function normaliseRecord(raw: StoredAttendance, employeeMap: Map<string, StoredEmployee>): AttendanceRecord {
  const emp = raw.employee_id != null ? employeeMap.get(String(raw.employee_id)) : undefined;
  const name = raw.employee_name ?? raw.nom_employe ?? (emp ? normalizeEmployeeName(emp) : "—");
  const pick = (keys: string[]) => {
    for (const k of keys) {
      const v = (raw as any)[k];
      if (v != null && v !== "") return String(v);
    }
    const nested = (raw as any).attendance ?? (raw as any).attendance_record ?? (raw as any).attributes ?? (raw as any).data ?? null;
    if (nested) {
      for (const k of keys) {
        const v = nested[k];
        if (v != null && v !== "") return String(v);
      }
    }
    return null;
  };

  const checkInKeys = [
    "check_in", "heure_arrivee", "in_time", "time_in", "arrival_time", "start_time", "clock_in", "checkIn", "checkInTime",
  ];
  const checkOutKeys = [
    "check_out", "heure_depart", "out_time", "time_out", "departure_time", "end_time", "clock_out", "checkOut", "checkOutTime",
  ];
  const workHoursKeys = [
    "work_hours", "heures_travaillees", "hours_worked", "working_hours", "hours", "duration", "total_hours", "worktime",
  ];

  const dateKeys = ["date", "attendance_date", "day", "recorded_at", "created_at"];

  return {
    id: raw.id ?? Math.random(),
    employee_id: raw.employee_id ?? "—",
    employee_name: name,
    initials: getInitials(name),
    department: raw.department ?? raw.departement ?? emp?.department ?? emp?.departement ?? "—",
    work_mode: (raw as any).work_mode ?? (emp as any)?.work_mode ?? "ONSITE",
    date: pick(dateKeys) ?? raw.date ?? "",
    check_in: pick(checkInKeys) ?? "—",
    check_out: pick(checkOutKeys) ?? "—",
    work_hours: pick(workHoursKeys) ?? "—",
    status: normalizeStatus(raw.status ?? raw.statut),
  };
}

function aggregateAttendance(rows: StoredAttendance[]): StoredAttendance[] {
  const map = new Map<string, {
    employee_id?: string | number;
    employee_name?: string;
    department?: string;
    work_mode?: string;
    date?: string;
    inIso?: string | null;
    outIso?: string | null;
  }>();

  for (const r of rows) {
    const empId = r.employee_id ?? "unknown";
    const created = r.created_at ?? r.date ?? null;
    let dateKey = r.date ?? "";
    if (created) {
      const d = new Date(created);
      if (!Number.isNaN(d.getTime())) dateKey = d.toISOString().slice(0, 10);
    }
    const key = `${empId}|${dateKey}`;
    const entry = map.get(key) ?? { employee_id: r.employee_id, employee_name: r.employee_name ?? r.nom_employe, department: r.department ?? r.departement, work_mode: r.work_mode, date: dateKey, inIso: null, outIso: null };

    const action = (r.action ?? (r as any).action ?? "").toString().toUpperCase();
    const ts = created ? new Date(created) : null;
    if (ts && !Number.isNaN(ts.getTime())) {
      const iso = ts.toISOString();
      if (action === "IN") {
        if (!entry.inIso || iso < entry.inIso) entry.inIso = iso;
      } else if (action === "OUT") {
        if (!entry.outIso || iso > entry.outIso) entry.outIso = iso;
      }
    }

    map.set(key, entry);
  }

  const fmtTime = (iso?: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  };

  const fmtDuration = (inIso?: string | null, outIso?: string | null) => {
    if (!inIso || !outIso) return null;
    const a = new Date(inIso).getTime();
    const b = new Date(outIso).getTime();
    if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return null;
    const mins = Math.round((b - a) / 60000);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m.toString().padStart(2, "0")}m`;
  };

  const out: StoredAttendance[] = [];
  for (const [, e] of map.entries()) {
    out.push({
      employee_id: e.employee_id,
      employee_name: e.employee_name,
      department: e.department,
      work_mode: e.work_mode,
      date: e.date,
      check_in: fmtTime(e.inIso) ?? undefined,
      check_out: fmtTime(e.outIso) ?? undefined,
      work_hours: fmtDuration(e.inIso, e.outIso) ?? undefined,
    });
  }
  return out;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

function parseWorkHoursToMinutes(s?: string | null | undefined): number {
  if (!s) return 0;
  // formats: "8h 45m", "5h", "8:45", "9h 00m"
  const hmatch = /(?:(\d+)\s*h)/i.exec(s);
  const mmatch = /(?:(\d+)\s*m)/i.exec(s);
  if (hmatch) {
    const h = parseInt(hmatch[1], 10) || 0;
    const m = mmatch ? parseInt(mmatch[1], 10) || 0 : 0;
    return h * 60 + m;
  }
  const col = /^(\d+):(\d+)$/i.exec(s.trim());
  if (col) return parseInt(col[1], 10) * 60 + parseInt(col[2], 10);
  const num = parseInt(s.replace(/[^0-9]/g, ""), 10);
  return Number.isNaN(num) ? 0 : num;
}

function formatTotalHours(records: AttendanceRecord[]): string {
  const mins = records.reduce((acc, r) => acc + parseWorkHoursToMinutes(r.work_hours), 0);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

function WeeklyBars({ records }: { records: AttendanceRecord[] }) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const counts = new Array(7).fill(0);
  for (const r of records) {
    const d = new Date(r.date);
    if (!Number.isNaN(d.getTime())) counts[d.getDay()] += 1;
  }
  const max = Math.max(1, ...counts);
  return (
    <div className="flex items-end gap-3 h-40">
      {counts.map((c, i) => (
        <div key={i} className="flex-1 text-center">
          <div className="mx-auto h-full flex items-end">
            <div className="bg-emerald-400" style={{ height: `${(c / max) * 100}%`, width: 24, borderRadius: 6 }} />
          </div>
          <div className="text-xs text-slate-500 mt-2">{days[i]}</div>
        </div>
      ))}
    </div>
  );
}

function TrendPlaceholder() {
  return (
    <div className="h-40 flex items-center justify-center text-slate-400">Graphique de tendance (placeholder)</div>
  );
}

function departmentRows(records: AttendanceRecord[]) {
  const map = new Map<string, { total: number; present: number; mins: number }>();
  for (const r of records) {
    const d = r.department ?? "—";
    const acc = map.get(d) ?? { total: 0, present: 0, mins: 0 };
    acc.total += 1;
    if (r.status === "PRESENT") acc.present += 1;
    acc.mins += parseWorkHoursToMinutes(r.work_hours);
    map.set(d, acc);
  }
  const out: { department: string; presenceRate: number; avgHours: string; status: AttendanceStatus }[] = [];
  for (const [department, v] of map.entries()) {
    const rate = (v.present / Math.max(1, v.total)) * 100;
    const avgMins = Math.round(v.mins / Math.max(1, v.total));
    const h = Math.floor(avgMins / 60);
    const m = avgMins % 60;
    let status: AttendanceStatus = "PRESENT";
    if (rate >= 90) status = "PRESENT";
    else if (rate >= 70) status = "LATE";
    else if (rate >= 40) status = "HALF_DAY";
    else status = "ABSENT";
    out.push({ department, presenceRate: rate, avgHours: `${h}h ${m.toString().padStart(2, "0")}m`, status });
  }
  return out.sort((a, b) => b.presenceRate - a.presenceRate);
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getCurrentCompanyName(): string {
  if (typeof window === "undefined") return "";
  try {
    const u = JSON.parse(localStorage.getItem("current_user") ?? "null") as StoredUser | null;
    const u2 = JSON.parse(localStorage.getItem("user") ?? "null") as StoredUser | null;
    return u?.nom_entreprise ?? u2?.nom_entreprise ?? "";
  } catch { return ""; }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<AttendanceStatus, { label: string; className: string; icon: React.ReactNode }> = {
  PRESENT: {
    label: "Present",
    className: "bg-slate-900 text-white",
    icon: (
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
  },
  ABSENT: {
    label: "Absent",
    className: "bg-rose-50 text-rose-600 border border-rose-200",
    icon: (
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
      </svg>
    ),
  },
  LATE: {
    label: "Late",
    className: "bg-amber-50 text-amber-600 border border-amber-200",
    icon: (
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
  HALF_DAY: {
    label: "Half Day",
    className: "bg-blue-50 text-blue-600 border border-blue-200",
    icon: (
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
};

function StatusBadge({ status }: { status: AttendanceStatus }) {
  const { label, className, icon } = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
      {icon}{label}
    </span>
  );
}

function StatCard({ label, count, icon, iconColor }: { label: string; count: number; icon: React.ReactNode; iconColor: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
      <p className="mb-4 text-sm font-medium text-slate-500">{label}</p>
      <div className={`flex items-center gap-3 text-3xl font-extrabold text-slate-800 ${iconColor}`}>
        {icon}
        <span className="text-slate-800">{count}</span>
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg className="h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg className="h-4 w-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Tab = "historique" | "rapports";

export default function HistoriqueRapportsPage() {
  const { lang } = useApp();

  const fmtWorkMode = (mode?: string) => {
    const m = (mode ?? "").toUpperCase();
    const l = lang ?? "fr";
    if (m === "TELEWORK") return l === "fr" ? "Télétravail" : l === "ar" ? "عن بعد" : "Remote";
    if (m === "HYBRID") return l === "fr" ? "Hybride" : l === "ar" ? "هجين" : "Hybrid";
    return l === "fr" ? "Présentiel" : l === "ar" ? "حضوري" : "Onsite";
  };

  const [activeTab, setActiveTab] = useState<Tab>("historique");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  // ── Load ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const companyName = getCurrentCompanyName();
        const [response, employeeMap] = await Promise.all([
          fetch(`${ATTENDANCE_API_BASE}/`, { headers: getAuthHeaders() }),
          loadEmployeeMap(companyName),
        ]);
        if (!response.ok) throw new Error("API unavailable");
        const raw = await response.json();
        console.debug("attendance raw:", raw);
        const stored: StoredAttendance[] = Array.isArray(raw) ? raw
          : Array.isArray(raw?.results) ? raw.results
          : Array.isArray(raw?.items) ? raw.items
          : Array.isArray(raw?.data) ? raw.data : [];

        // Aggregate IN/OUT rows per employee+date into combined records
        const aggregated = aggregateAttendance(stored);
        setRecords(aggregated.map((r) => normaliseRecord(r, employeeMap)));
      } catch {
        setRecords(defaultRecords);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // ── Stats ─────────────────────────────────────────────────────────────────

  const present = records.filter((r) => r.status === "PRESENT").length;
  const absent = records.filter((r) => r.status === "ABSENT").length;
  const late = records.filter((r) => r.status === "LATE").length;
  const halfDay = records.filter((r) => r.status === "HALF_DAY").length;

  const departments = useMemo(() => {
    const set = new Set(records.map((r) => r.department).filter((d) => d !== "—"));
    return Array.from(set).sort();
  }, [records]);

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const matchSearch = r.employee_name.toLowerCase().includes(search.toLowerCase());
      const matchDept = filterDept === "all" || r.department === filterDept;
      const matchStatus = filterStatus === "all" || r.status === filterStatus;
      return matchSearch && matchDept && matchStatus;
    });
  }, [records, search, filterDept, filterStatus]);

  const handleExport = () => {
    const headers = ["Employee", "Department", "Mode", "Date", "Check In", "Check Out", "Work Hours", "Status"];
    const rows = filtered.map((r) => [r.employee_name, r.department, fmtWorkMode(r.work_mode), r.date, r.check_in, r.check_out, r.work_hours, r.status]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "attendance_report.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <main className="flex-1 bg-[#f6f7fb] min-h-screen px-6 py-6 md:px-10">
      <div className="max-w-7xl mx-auto">

        {/* ── Header card ── */}
        <section className="mt-4 rounded-3xl overflow-hidden bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-slate-200/70">

          {/* Gradient banner */}
          <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-8 py-8 md:px-10 md:py-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 text-white">
              <div>
                <h1 className="text-3xl font-extrabold leading-tight">Historique &amp; Rapports</h1>
                <p className="mt-2 text-white/80 text-sm">Consultez l'historique des présences et générez des rapports détaillés</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {[
                  { label: "Présents", count: present, color: "bg-emerald-400/20 text-emerald-100 border-emerald-300/30" },
                  { label: "Absents", count: absent, color: "bg-rose-400/20 text-rose-100 border-rose-300/30" },
                  { label: "En retard", count: late, color: "bg-amber-400/20 text-amber-100 border-amber-300/30" },
                  { label: "Mi-temps", count: halfDay, color: "bg-blue-400/20 text-blue-100 border-blue-300/30" },
                ].map(({ label, count, color }) => (
                  <div key={label} className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold backdrop-blur-sm ${color}`}>
                    <span className="text-lg font-extrabold">{count}</span>
                    <span className="font-normal opacity-90">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Body ── */}
          <div className="px-6 py-6 md:px-8 md:py-8">

            {/* Tabs */}
            <div className="mb-8 inline-flex rounded-2xl border border-slate-200 bg-slate-100 p-1">
              {(["historique", "rapports"] as Tab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-xl px-6 py-2 text-sm font-semibold transition-all ${
                    activeTab === tab
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {tab === "historique" ? "Historique" : "Rapports & Analytics"}
                </button>
              ))}
            </div>

            {activeTab === "historique" && (
              <>
                {/* Stat cards */}
                <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <StatCard label="Present" count={present} iconColor="text-emerald-500"
                    icon={<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>} />
                  <StatCard label="Absent" count={absent} iconColor="text-rose-500"
                    icon={<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>} />
                  <StatCard label="Late Arrivals" count={late} iconColor="text-amber-500"
                    icon={<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>} />
                  <StatCard label="Half Day" count={halfDay} iconColor="text-blue-500"
                    icon={<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>} />
                </div>

                {/* Table card */}
                <div className="rounded-2xl border border-slate-200/70 overflow-hidden">
                  {/* Table header */}
                  <div className="flex flex-col gap-4 px-6 py-5 border-b border-slate-200 bg-white sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-800">Attendance Records</h2>
                      <p className="text-xs text-slate-500 mt-0.5">Complete history of employee attendance</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExport}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 shadow-sm"
                    >
                      <DownloadIcon />Export
                    </button>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-col gap-3 px-6 py-4 border-b border-slate-100 bg-slate-50/60 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2"><SearchIcon /></span>
                      <input
                        type="text"
                        placeholder="Search by employee name..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm text-slate-700 placeholder-slate-400 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                    <div className="flex gap-2">
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><FilterIcon /></span>
                        <select
                          value={filterDept}
                          onChange={(e) => setFilterDept(e.target.value)}
                          className="appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-400"
                        >
                          <option value="all">All Department</option>
                          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><FilterIcon /></span>
                        <select
                          value={filterStatus}
                          onChange={(e) => setFilterStatus(e.target.value)}
                          className="appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-400"
                        >
                          <option value="all">All Status</option>
                          <option value="PRESENT">Present</option>
                          <option value="ABSENT">Absent</option>
                          <option value="LATE">Late</option>
                          <option value="HALF_DAY">Half Day</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Table */}
                  {loading ? (
                    <div className="px-6 py-10 text-center text-sm text-slate-500">Chargement des données...</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-white">
                            {["Employee", "Department", "Mode", "Date", "Check In", "Check Out", "Work Hours", "Status"].map((col) => (
                              <th key={col} className="px-5 py-3 text-left text-xs font-semibold text-slate-700">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {filtered.map((record, idx) => (
                            <tr
                              key={record.id}
                              className={`border-b border-slate-100 transition-colors hover:bg-slate-50/60 ${idx === filtered.length - 1 ? "border-b-0" : ""}`}
                            >
                              {/* Employee */}
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-600">
                                    {record.initials}
                                  </div>
                                  <span className="font-semibold text-slate-800">{record.employee_name}</span>
                                </div>
                              </td>
                              {/* Department */}
                              <td className="px-5 py-4 text-slate-500">{record.department}</td>
                              {/* Mode */}
                              <td className="px-5 py-4 text-slate-500">{fmtWorkMode(record.work_mode)}</td>
                              {/* Date */}
                              <td className="px-5 py-4">
                                <div className="flex items-center gap-2 text-slate-600">
                                  <CalendarIcon />{formatDate(record.date)}
                                </div>
                              </td>
                              {/* Check In */}
                              <td className="px-5 py-4 tabular-nums text-slate-700">{record.check_in}</td>
                              {/* Check Out */}
                              <td className="px-5 py-4 tabular-nums text-slate-700">{record.check_out}</td>
                              {/* Work Hours */}
                              <td className="px-5 py-4 font-semibold tabular-nums text-slate-800">{record.work_hours}</td>
                              {/* Status */}
                              <td className="px-5 py-4">
                                <StatusBadge status={record.status} />
                              </td>
                            </tr>
                          ))}
                          {filtered.length === 0 && (
                            <tr>
                              <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                                Aucun enregistrement trouvé.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === "rapports" && (
              <div>
                {/* Report header */}
                <div className="rounded-2xl border border-slate-200/70 bg-white p-6 mb-6">
                  <div className="flex flex-col md:flex-row md:items-center md:gap-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold">Générer un Rapport</h3>
                      <p className="text-sm text-slate-500">Configurez et téléchargez des rapports de présence</p>
                    </div>
                    <div className="flex gap-3 mt-4 md:mt-0">
                      <select className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm">
                        <option>Résumé de présence</option>
                        <option>Détails journaliers</option>
                      </select>
                      <input type="date" className="rounded-xl border border-slate-200 bg-white px-4 py-2" />
                      <select className="rounded-xl border border-slate-200 bg-white px-4 py-2">
                        <option>Tous les départements</option>
                        {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                      <button className="rounded-xl bg-blue-600 text-white px-4 py-2">Générer & Télécharger</button>
                    </div>
                  </div>
                </div>

                {/* Metric cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-6">
                    <p className="text-sm text-slate-500">Taux de présence moyen</p>
                    <div className="mt-4 text-3xl font-extrabold">{Math.round((present / Math.max(1, records.length)) * 1000) / 10}%</div>
                    <p className="text-xs text-slate-400 mt-1">par rapport au mois dernier</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-6">
                    <p className="text-sm text-slate-500">Total heures travaillées</p>
                    <div className="mt-4 text-3xl font-extrabold">{formatTotalHours(records)}</div>
                    <p className="text-xs text-slate-400 mt-1">Cette période, tous employés</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-6">
                    <p className="text-sm text-slate-500">Employés actifs</p>
                    <div className="mt-4 text-3xl font-extrabold">{new Set(records.map(r => r.employee_id)).size}</div>
                    <p className="text-xs text-slate-400 mt-1">nouveaux ce mois-ci</p>
                  </div>
                </div>

                {/* Charts area */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-6">
                    <h4 className="font-semibold mb-3">Vue hebdomadaire des présences</h4>
                    <WeeklyBars records={records} />
                  </div>
                  <div className="rounded-2xl border border-slate-200/70 bg-white p-6">
                    <h4 className="font-semibold mb-3">Tendance de présence</h4>
                    <TrendPlaceholder />
                  </div>
                </div>

                {/* Department stats table */}
                <div className="rounded-2xl border border-slate-200/70 bg-white p-6">
                  <h4 className="font-semibold mb-4">Statistiques par département</h4>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-600 border-b pb-2">
                        <th className="pb-2">Département</th>
                        <th className="pb-2">Taux de présence</th>
                        <th className="pb-2">Moy. heures travail</th>
                        <th className="pb-2">Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departmentRows(records).map((row) => (
                        <tr key={row.department} className="border-b last:border-b-0">
                          <td className="py-3 text-slate-700">{row.department}</td>
                          <td className="py-3 text-slate-700">{Math.round(row.presenceRate * 10) / 10}%</td>
                          <td className="py-3 text-slate-700">{row.avgHours}</td>
                          <td className="py-3"><StatusBadge status={row.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
