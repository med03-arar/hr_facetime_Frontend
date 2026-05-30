"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";

type Lang = "fr" | "en" | "ar";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const USERS_API_BASE = process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;
const ATTENDANCE_API_BASE =
  process.env.NEXT_PUBLIC_ATTENDANCE_API_BASE ?? `${API_ORIGIN}/api/v1/attendance`;
const LEAVES_API_BASE =
  process.env.NEXT_PUBLIC_LEAVES_API_BASE ?? `${API_ORIGIN}/api/v1/leaves`;

type Employee = {
  id: number;
  nom_complet?: string;
  email?: string;
  role?: string;
  status?: string;
  dept?: string;
  poste?: string;
  nom_entreprise?: string;
  created_at?: string;
};

type AttendanceRecord = {
  id: number;
  employee_id: number;
  employee_name?: string;
  employee_email?: string;
  department?: string;
  poste?: string;
  action: "IN" | "OUT";
  work_mode: "ONSITE" | "TELEWORK";
  method?: string;
  source?: string;
  created_at?: string;
};

type LeaveRecord = {
  id: number;
  employee_id: number;
  start_date?: string;
  end_date?: string;
  status?: string;
};

type TodayStats = {
  total_records: number;
  checked_in: number;
  checked_out: number;
  onsite: number;
  telework: number;
};

const dashboardText: Record<Lang, Record<string, string>> = {
  fr: {
    "header.title": "Dashboard RH",
    "header.welcome": "Bienvenue",
    "stats.totalEmployees": "Total Employés",
    "stats.presentToday": "Présents Aujourd'hui",
    "stats.absentToday": "Absents Aujourd'hui",
    "stats.lateArrivals": "Pointages Aujourd'hui",
    "stats.totalTrend": "employés enregistrés",
    "stats.presentRate": "employés avec entrée IN",
    "stats.absentTrend": "estimés sans entrée aujourd'hui",
    "stats.lateRate": "records IN/OUT aujourd'hui",
    "chart.weekly.title": "Vue Hebdomadaire des Présences",
    "chart.weekly.subtitle": "Pointages réels par jour",
    "legend.present": "Présent",
    "legend.absent": "Absent",
    "legend.late": "Sortie",
    "chart.departments.title": "Employés par Département",
    "chart.departments.subtitle": "Distribution réelle des équipes",
    "activity.title": "Activité Récente",
    "activity.subtitle": "Derniers pointages des employés",
    "table.employee": "Employé",
    "table.department": "Département",
    "table.status": "Statut",
    "table.time": "Heure",
    "status.present": "Présent",
    "status.absent": "Absent",
    "status.late": "Sortie",
    "common.loading": "Chargement...",
    "common.empty": "Aucune activité trouvée.",
    "common.refresh": "Actualiser",
    "common.company": "Entreprise",
  },
  en: {
    "header.title": "HR Dashboard",
    "header.welcome": "Welcome",
    "stats.totalEmployees": "Total Employees",
    "stats.presentToday": "Present Today",
    "stats.absentToday": "Absent Today",
    "stats.lateArrivals": "Today Records",
    "stats.totalTrend": "registered employees",
    "stats.presentRate": "employees with IN today",
    "stats.absentTrend": "estimated without IN today",
    "stats.lateRate": "IN/OUT records today",
    "chart.weekly.title": "Weekly Attendance Overview",
    "chart.weekly.subtitle": "Real attendance records by day",
    "legend.present": "Present",
    "legend.absent": "Absent",
    "legend.late": "Out",
    "chart.departments.title": "Employees by Department",
    "chart.departments.subtitle": "Real team distribution",
    "activity.title": "Recent Activity",
    "activity.subtitle": "Latest employee attendance records",
    "table.employee": "Employee",
    "table.department": "Department",
    "table.status": "Status",
    "table.time": "Time",
    "status.present": "Present",
    "status.absent": "Absent",
    "status.late": "Out",
    "common.loading": "Loading...",
    "common.empty": "No activity found.",
    "common.refresh": "Refresh",
    "common.company": "Company",
  },
  ar: {
    "header.title": "لوحة الموارد البشرية",
    "header.welcome": "مرحبا",
    "stats.totalEmployees": "إجمالي الموظفين",
    "stats.presentToday": "الحاضرون اليوم",
    "stats.absentToday": "الغائبون اليوم",
    "stats.lateArrivals": "سجلات اليوم",
    "stats.totalTrend": "موظفون مسجلون",
    "stats.presentRate": "موظفون سجلوا الدخول اليوم",
    "stats.absentTrend": "تقدير لمن لم يسجل الدخول اليوم",
    "stats.lateRate": "سجلات دخول/خروج اليوم",
    "chart.weekly.title": "نظرة أسبوعية على الحضور",
    "chart.weekly.subtitle": "سجلات حضور حقيقية حسب اليوم",
    "legend.present": "حاضر",
    "legend.absent": "غائب",
    "legend.late": "خروج",
    "chart.departments.title": "الموظفون حسب القسم",
    "chart.departments.subtitle": "توزيع فعلي للفرق",
    "activity.title": "النشاط الأخير",
    "activity.subtitle": "آخر سجلات حضور الموظفين",
    "table.employee": "الموظف",
    "table.department": "القسم",
    "table.status": "الحالة",
    "table.time": "الوقت",
    "status.present": "حاضر",
    "status.absent": "غائب",
    "status.late": "خروج",
    "common.loading": "جارٍ التحميل...",
    "common.empty": "لا توجد أنشطة.",
    "common.refresh": "تحديث",
    "common.company": "الشركة",
  },
};

function dt(lang: Lang, key: string) {
  return dashboardText[lang]?.[key] ?? dashboardText.fr[key] ?? key;
}

function authHeaders(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getCurrentCompany(): string {
  if (typeof window === "undefined") return "";

  try {
    const raw = localStorage.getItem("current_user") || localStorage.getItem("user");
    if (!raw) return "";
    const user = JSON.parse(raw);
    return user.nom_entreprise || user.company || user.entreprise || "";
  } catch {
    return "";
  }
}

function formatTime(value?: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function ymd(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getStartOfWeek() {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diff);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function StatCard({
  title,
  value,
  sub,
  subColor,
  icon,
  iconColor,
}: {
  title: string;
  value: string | number;
  sub: string;
  subColor: string;
  icon: React.ReactNode;
  iconColor: string;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500">{title}</span>
        <span className={iconColor}>{icon}</span>
      </div>
      <div className="text-4xl font-bold text-[#1A1A2E]">{value}</div>
      <div className={`text-sm font-medium ${subColor}`}>{sub}</div>
    </div>
  );
}

function BarChart({ records }: { records: AttendanceRecord[] }) {
  const { lang } = useApp();
  const l = (lang === "ar" || lang === "en" || lang === "fr" ? lang : "fr") as Lang;

  const week = useMemo(() => {
    const start = getStartOfWeek();

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, []);

  const data = week.map((date) => {
    const key = ymd(date);

    const dayRecords = records.filter((r) => {
      if (!r.created_at) return false;
      return ymd(new Date(r.created_at)) === key;
    });

    const present = new Set(dayRecords.filter((r) => r.action === "IN").map((r) => r.employee_id)).size;
    const out = new Set(dayRecords.filter((r) => r.action === "OUT").map((r) => r.employee_id)).size;

    return {
      day: date.toLocaleDateString(l === "ar" ? "ar" : l === "en" ? "en-US" : "fr-FR", { weekday: "short" }),
      present,
      absent: 0,
      late: out,
    };
  });

  const max = Math.max(10, ...data.map((x) => Math.max(x.present, x.late, x.absent)));

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-1 text-base font-semibold text-[#1A1A2E]">{dt(l, "chart.weekly.title")}</div>
      <div className="mb-5 text-sm text-gray-400">{dt(l, "chart.weekly.subtitle")}</div>

      <div className="flex h-48 items-end gap-3">
        <div className="flex h-full flex-col justify-between pr-1 text-right text-xs text-gray-400">
          {[max, Math.round(max * 0.75), Math.round(max * 0.5), Math.round(max * 0.25), 0].map((v) => (
            <span key={v}>{v}</span>
          ))}
        </div>

        {data.map((d) => (
          <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex w-full flex-col-reverse gap-0.5" style={{ height: "160px" }}>
              <div
                className="w-full rounded-t-sm bg-emerald-500"
                style={{ height: `${Math.max(4, (d.present / max) * 160)}px` }}
                title={`${dt(l, "legend.present")}: ${d.present}`}
              />
              <div
                className="w-full bg-amber-500"
                style={{ height: `${d.late ? Math.max(4, (d.late / max) * 50) : 0}px` }}
                title={`${dt(l, "legend.late")}: ${d.late}`}
              />
            </div>
            <span className="mt-1 text-xs text-gray-400">{d.day}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-5">
        {[
          { color: "#22c55e", label: dt(l, "legend.present") },
          { color: "#ef4444", label: dt(l, "legend.absent") },
          { color: "#f59e0b", label: dt(l, "legend.late") },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ background: item.color }} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function PieChart({ employees }: { employees: Employee[] }) {
  const { lang } = useApp();
  const l = (lang === "ar" || lang === "en" || lang === "fr" ? lang : "fr") as Lang;

  const depts = useMemo(() => {
    const map = new Map<string, number>();

    employees.forEach((employee) => {
      const key = employee.dept || "—";
      map.set(key, (map.get(key) || 0) + 1);
    });

    const total = employees.length || 1;
    const colors = ["#3b82f6", "#8b5cf6", "#22c55e", "#f59e0b", "#ef4444", "#14b8a6"];

    return Array.from(map.entries())
      .slice(0, 6)
      .map(([name, count], index) => ({
        name,
        count,
        pct: Math.round((count / total) * 100),
        color: colors[index % colors.length],
      }));
  }, [employees]);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-1 text-base font-semibold text-[#1A1A2E]">{dt(l, "chart.departments.title")}</div>
      <div className="mb-5 text-sm text-gray-400">{dt(l, "chart.departments.subtitle")}</div>

      <div className="flex h-48 flex-col justify-start space-y-2 overflow-hidden">
        {depts.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm text-gray-400">—</div>
        ) : (
          depts.map((d) => (
            <div key={d.name} className="space-y-1">
              <div className="flex items-center justify-between gap-3 text-xs text-gray-500">
                <span className="truncate font-medium text-[#1A1A2E]">{d.name}</span>
                <span>{d.count}</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(8, d.pct)}%`, background: d.color }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function statusBadge(s: "Present" | "Absent" | "Late") {
  const map: Record<string, string> = {
    Present: "border border-green-200 bg-green-50 text-green-700",
    Late: "border border-amber-200 bg-amber-50 text-amber-700",
    Absent: "border border-red-200 bg-red-50 text-red-700",
  };

  return map[s] ?? "";
}

function RecentActivity({ records, employees }: { records: AttendanceRecord[]; employees: Employee[] }) {
  const { lang } = useApp();
  const l = (lang === "ar" || lang === "en" || lang === "fr" ? lang : "fr") as Lang;

  const latest = records.slice(0, 8);

  const employeeMap = new Map(employees.map((e) => [e.id, e]));

  const statusMap: Record<string, string> = {
    Present: dt(l, "status.present"),
    Absent: dt(l, "status.absent"),
    Late: dt(l, "status.late"),
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-1 text-base font-semibold text-[#1A1A2E]">{dt(l, "activity.title")}</div>
      <div className="mb-5 text-sm text-gray-400">{dt(l, "activity.subtitle")}</div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-xs text-gray-400">
              <th className="pb-3 text-left font-medium">{dt(l, "table.employee")}</th>
              <th className="pb-3 text-left font-medium">{dt(l, "table.department")}</th>
              <th className="pb-3 text-left font-medium">{dt(l, "table.status")}</th>
              <th className="pb-3 text-left font-medium">{dt(l, "table.time")}</th>
            </tr>
          </thead>

          <tbody>
            {latest.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-gray-400">{dt(l, "common.empty")}</td>
              </tr>
            ) : (
              latest.map((record) => {
                const employee = employeeMap.get(record.employee_id);
                const status = record.action === "IN" ? "Present" : "Late";

                return (
                  <tr key={record.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 font-medium text-[#1A1A2E]">
                      {record.employee_name || employee?.nom_complet || record.employee_email || `#${record.employee_id}`}
                    </td>
                    <td className="py-3 text-gray-500">{record.department || employee?.dept || "—"}</td>
                    <td className="py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge(status)}`}>
                        {statusMap[status] ?? status}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-gray-500">{formatTime(record.created_at)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function RhDashboard() {
  const { lang } = useApp();
  const l = (lang === "ar" || lang === "en" || lang === "fr" ? lang : "fr") as Lang;
  const isArabic = l === "ar";

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [todayStats, setTodayStats] = useState<TodayStats | null>(null);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const company = useMemo(() => getCurrentCompany(), []);

  const load = async () => {
    setLoading(true);

    const usersParams = new URLSearchParams();
    usersParams.set("role", "EMPLOYEE");
    if (company) usersParams.set("nom_entreprise", company);

    const attendanceParams = new URLSearchParams();
    attendanceParams.set("limit", "500");
    if (company) attendanceParams.set("company", company);

    const statsParams = new URLSearchParams();
    if (company) statsParams.set("company", company);

    const [usersRes, attendanceRes, statsRes, leavesRes] = await Promise.all([
      fetch(`${USERS_API_BASE}/?${usersParams.toString()}`, { headers: authHeaders() }),
      fetch(`${ATTENDANCE_API_BASE}/?${attendanceParams.toString()}`, { headers: authHeaders() }),
      fetch(`${ATTENDANCE_API_BASE}/stats/today?${statsParams.toString()}`, { headers: authHeaders() }),
      fetch(`${LEAVES_API_BASE}/`, { headers: authHeaders() }),
    ]);

    const usersData = usersRes.ok ? await usersRes.json() : [];
    const attendanceData = attendanceRes.ok ? await attendanceRes.json() : [];
    const statsData = statsRes.ok ? await statsRes.json() : null;
    const leavesData = leavesRes.ok ? await leavesRes.json() : [];

    setEmployees(Array.isArray(usersData) ? usersData : []);
    setRecords(Array.isArray(attendanceData) ? attendanceData : []);
    setTodayStats(statsData);
    setLeaves(Array.isArray(leavesData) ? leavesData : []);

    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const totalEmployees = employees.length;
  const presentToday = todayStats?.checked_in ?? 0;

  const todayKey = new Date().toISOString().slice(0, 10);
  const leaveTodayIds = new Set(
    leaves
      .filter((leave) => {
        if (!leave.start_date || !leave.end_date) return false;
        if ((leave.status || "").toUpperCase() === "REJECTED") return false;
        return leave.start_date <= todayKey && leave.end_date >= todayKey;
      })
      .map((leave) => Number(leave.employee_id))
  );

  const presentIds = new Set(
    records
      .filter((r) => r.action === "IN" && r.created_at?.slice(0, 10) === todayKey)
      .map((r) => Number(r.employee_id))
  );

  const absentToday = employees.filter(
    (employee) => !presentIds.has(Number(employee.id)) && !leaveTodayIds.has(Number(employee.id))
  ).length;

  const todayRecords = todayStats?.total_records ?? 0;

  return (
    <main className="flex-1 bg-[#f6f7fb] p-8" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1A2E]">{dt(l, "header.title")}</h1>
          <p className="mt-1 text-sm text-gray-400">
            {dt(l, "header.welcome")} ·{" "}
            {new Date().toLocaleDateString(l === "fr" ? "fr-FR" : l === "ar" ? "ar" : "en-US", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          {company ? (
            <p className="mt-1 text-xs font-semibold text-blue-500">
              {dt(l, "common.company")}: {company}
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={load}
          className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm hover:bg-gray-50"
        >
          {loading ? dt(l, "common.loading") : dt(l, "common.refresh")}
        </button>
      </div>

      <div className="mb-6 grid gap-5 xl:grid-cols-4 md:grid-cols-2 grid-cols-1">
        <StatCard
          title={dt(l, "stats.totalEmployees")}
          value={totalEmployees}
          sub={`↑ ${dt(l, "stats.totalTrend")}`}
          subColor="text-green-500"
          iconColor="text-blue-400"
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="9" cy="7" r="4" />
              <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              <path d="M21 20c0-3-1.8-5.5-5-6" />
            </svg>
          }
        />

        <StatCard
          title={dt(l, "stats.presentToday")}
          value={presentToday}
          sub={dt(l, "stats.presentRate")}
          subColor="text-green-500"
          iconColor="text-green-400"
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              <path d="M16 11l2 2 4-4" strokeWidth="2.2" />
            </svg>
          }
        />

        <StatCard
          title={dt(l, "stats.absentToday")}
          value={absentToday}
          sub={`↓ ${dt(l, "stats.absentTrend")}`}
          subColor="text-red-400"
          iconColor="text-red-400"
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              <line x1="17" y1="17" x2="22" y2="22" strokeWidth="2.2" />
            </svg>
          }
        />

        <StatCard
          title={dt(l, "stats.lateArrivals")}
          value={todayRecords}
          sub={dt(l, "stats.lateRate")}
          subColor="text-amber-500"
          iconColor="text-amber-400"
          icon={
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
          }
        />
      </div>

      <div className="mb-6 grid gap-5 xl:grid-cols-5 grid-cols-1">
        <div className="xl:col-span-3">
          <BarChart records={records} />
        </div>
        <div className="xl:col-span-2">
          <PieChart employees={employees} />
        </div>
      </div>

      <RecentActivity records={records} employees={employees} />
    </main>
  );
}
