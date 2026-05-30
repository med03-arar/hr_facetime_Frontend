"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const USERS_API_BASE = process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;

type Lang = "fr" | "en" | "ar";

type SessionUser = {
  nom_entreprise?: string;
  role?: string;
};

type RhUser = {
  id: number;
  nom_complet?: string;
  email?: string;
  role?: string;
  status?: string;
  dept?: string;
  nom_entreprise?: string;
  created_at?: string;
};

type WeekPoint = {
  day: string;
  created: number;
  active: number;
  suspended: number;
};

const dashboardText: Record<Lang, Record<string, string>> = {
  fr: {
    "header.title": "Dashboard Admin",
    "header.welcome": "Bienvenue",
    "common.loading": "Chargement...",
    "common.refresh": "Actualiser",
    "common.empty": "Aucun RH trouve.",
    "common.company": "Entreprise",
    "stats.totalRh": "Total RH",
    "stats.activeRh": "RH Actifs",
    "stats.suspendedRh": "RH Suspendus",
    "stats.newRhMonth": "Nouveaux RH ce mois",
    "stats.totalTrend": "RH enregistres",
    "stats.activeRate": "comptes actifs",
    "stats.suspendedTrend": "comptes suspendus",
    "stats.newRate": "crees ce mois-ci",
    "chart.weekly.title": "Creation Hebdomadaire des RH",
    "chart.weekly.subtitle": "Nouveaux comptes RH par jour",
    "legend.created": "Crees",
    "legend.active": "Actifs",
    "legend.suspended": "Suspendus",
    "activity.title": "Activite Recente",
    "activity.subtitle": "Derniers comptes RH crees ou modifies",
    "table.rh": "RH",
    "table.department": "Departement",
    "table.status": "Statut",
    "table.time": "Heure",
    "status.active": "Actif",
    "status.suspended": "Suspendu",
    "status.pending": "En attente",
  },
  en: {
    "header.title": "Admin Dashboard",
    "header.welcome": "Welcome",
    "common.loading": "Loading...",
    "common.refresh": "Refresh",
    "common.empty": "No RH accounts found.",
    "common.company": "Company",
    "stats.totalRh": "Total RH",
    "stats.activeRh": "Active RH",
    "stats.suspendedRh": "Suspended RH",
    "stats.newRhMonth": "New RH this month",
    "stats.totalTrend": "registered RH accounts",
    "stats.activeRate": "active accounts",
    "stats.suspendedTrend": "suspended accounts",
    "stats.newRate": "created this month",
    "chart.weekly.title": "Weekly RH Creation",
    "chart.weekly.subtitle": "New RH accounts by day",
    "legend.created": "Created",
    "legend.active": "Active",
    "legend.suspended": "Suspended",
    "activity.title": "Recent Activity",
    "activity.subtitle": "Latest RH accounts created or updated",
    "table.rh": "RH",
    "table.department": "Department",
    "table.status": "Status",
    "table.time": "Time",
    "status.active": "Active",
    "status.suspended": "Suspended",
    "status.pending": "Pending",
  },
  ar: {
    "header.title": "لوحة تحكم Admin",
    "header.welcome": "مرحبا",
    "common.loading": "جارٍ التحميل...",
    "common.refresh": "تحديث",
    "common.empty": "لا توجد حسابات RH.",
    "common.company": "الشركة",
    "stats.totalRh": "إجمالي RH",
    "stats.activeRh": "RH النشطون",
    "stats.suspendedRh": "RH الموقوفون",
    "stats.newRhMonth": "RH الجدد هذا الشهر",
    "stats.totalTrend": "حسابات RH مسجلة",
    "stats.activeRate": "حسابات نشطة",
    "stats.suspendedTrend": "حسابات موقوفة",
    "stats.newRate": "تم إنشاؤها هذا الشهر",
    "chart.weekly.title": "إنشاء RH أسبوعياً",
    "chart.weekly.subtitle": "حسابات RH الجديدة حسب اليوم",
    "legend.created": "تم الإنشاء",
    "legend.active": "نشط",
    "legend.suspended": "موقوف",
    "activity.title": "النشاط الأخير",
    "activity.subtitle": "آخر حسابات RH المنشأة أو المعدلة",
    "table.rh": "RH",
    "table.department": "القسم",
    "table.status": "الحالة",
    "table.time": "الوقت",
    "status.active": "نشط",
    "status.suspended": "موقوف",
    "status.pending": "قيد الانتظار",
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
    const user = JSON.parse(raw) as SessionUser;
    return user.nom_entreprise || "";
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
  title, value, sub, subColor, icon, iconColor,
}: {
  title: string; value: string | number; sub: string; subColor: string;
  icon: React.ReactNode; iconColor: string;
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

function BarChart({ users }: { users: RhUser[] }) {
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

  const data: WeekPoint[] = week.map((date) => {
    const key = ymd(date);
    const dayUsers = users.filter((user) => user.created_at && ymd(new Date(user.created_at)) === key);
    return {
      day: date.toLocaleDateString(l === "ar" ? "ar" : l === "en" ? "en-US" : "fr-FR", { weekday: "short" }),
      created: dayUsers.length,
      active: dayUsers.filter((user) => (user.status || "").toUpperCase() === "ACTIVE").length,
      suspended: dayUsers.filter((user) => (user.status || "").toUpperCase() === "SUSPENDED").length,
    };
  });

  const max = Math.max(1, ...data.map((item) => item.created));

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

        {data.map((item) => (
          <div key={item.day} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex w-full flex-col-reverse gap-0.5" style={{ height: "160px" }}>
              <div
                className="w-full rounded-t-sm bg-emerald-500"
                style={{ height: `${Math.max(4, (item.created / max) * 160)}px` }}
                title={`${dt(l, "legend.created")}: ${item.created}`}
              />
              <div
                className="w-full bg-blue-500"
                style={{ height: `${item.active ? Math.max(4, (item.active / max) * 45) : 0}px` }}
                title={`${dt(l, "status.active")}: ${item.active}`}
              />
              <div
                className="w-full bg-red-500"
                style={{ height: `${item.suspended ? Math.max(4, (item.suspended / max) * 45) : 0}px` }}
                title={`${dt(l, "status.suspended")}: ${item.suspended}`}
              />
            </div>
            <span className="mt-1 text-xs text-gray-400">{item.day}</span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-5">
        {[
          { color: "#22c55e", label: dt(l, "legend.created") },
          { color: "#3b82f6", label: dt(l, "legend.active") },
          { color: "#ef4444", label: dt(l, "legend.suspended") },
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

function PageHeader({ l, loading, onRefresh }: { l: Lang; loading: boolean; onRefresh: () => void }) {
  const isArabic = l === "ar";
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-[#1A1A2E]">{dt(l, "header.title")}</h1>
        <p className="mt-1 text-sm text-gray-400">
          {dt(l, "header.welcome")} · {new Date().toLocaleDateString(l === "fr" ? "fr-FR" : l === "ar" ? "ar" : "en-US", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm hover:bg-gray-50"
        aria-label="refresh"
      >
        {loading ? dt(l, "common.loading") : dt(l, "common.refresh")}
      </button>
    </div>
  );
}

function StatsGrid({ l, totalRh, activeRh, suspendedRh, newRhMonth }: { l: Lang; totalRh: number; activeRh: number; suspendedRh: number; newRhMonth: number }) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title={dt(l, "stats.totalRh")}
        value={totalRh}
        sub={`↑ ${dt(l, "stats.totalTrend")}`}
        subColor="text-green-500"
        iconColor="text-blue-400"
        icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="7" r="4"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 20c0-3-1.8-5.5-5-6"/></svg>}
      />
      <StatCard
        title={dt(l, "stats.activeRh")}
        value={activeRh}
        sub={dt(l, "stats.activeRate")}
        subColor="text-green-500"
        iconColor="text-green-400"
        icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/><path d="M16 11l2 2 4-4" strokeWidth="2.2"/></svg>}
      />
      <StatCard
        title={dt(l, "stats.suspendedRh")}
        value={suspendedRh}
        sub={`↓ ${dt(l, "stats.suspendedTrend")}`}
        subColor="text-red-400"
        iconColor="text-red-400"
        icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/><line x1="17" y1="17" x2="22" y2="22" strokeWidth="2.2"/></svg>}
      />
      <StatCard
        title={dt(l, "stats.newRhMonth")}
        value={newRhMonth}
        sub={dt(l, "stats.newRate")}
        subColor="text-amber-500"
        iconColor="text-amber-400"
        icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>}
      />
    </div>
  );
}

function ChartsGrid({ users }: { users: RhUser[] }) {
  return (
    <div className="mb-6 grid grid-cols-1 gap-5">
      <div>
        <BarChart users={users} />
      </div>
    </div>
  );
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    ACTIVE: "border border-green-200 bg-green-50 text-green-700",
    SUSPENDED: "border border-red-200 bg-red-50 text-red-700",
    PENDING: "border border-amber-200 bg-amber-50 text-amber-700",
  };

  return map[status] ?? map.PENDING;
}

function RecentActivity({ users }: { users: RhUser[] }) {
  const { lang } = useApp();
  const l = (lang === "ar" || lang === "en" || lang === "fr" ? lang : "fr") as Lang;
  const latest = [...users]
    .sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, 8);

  const statusMap: Record<string, string> = {
    ACTIVE: dt(l, "status.active"),
    SUSPENDED: dt(l, "status.suspended"),
    PENDING: dt(l, "status.pending"),
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-1 text-base font-semibold text-[#1A1A2E]">{dt(l, "activity.title")}</div>
      <div className="mb-5 text-sm text-gray-400">{dt(l, "activity.subtitle")}</div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-xs text-gray-400">
              <th className="pb-3 text-left font-medium">{dt(l, "table.rh")}</th>
              <th className="pb-3 text-left font-medium">{dt(l, "table.status")}</th>
              <th className="pb-3 text-left font-medium">{dt(l, "table.time")}</th>
            </tr>
          </thead>
          <tbody>
            {latest.length === 0 ? (
              <tr>
                <td colSpan={3} className="py-8 text-center text-gray-400">{dt(l, "common.empty")}</td>
              </tr>
            ) : (
              latest.map((user) => {
                const status = (user.status || "PENDING").toUpperCase();

                return (
                  <tr key={user.id} className="border-b border-gray-50 last:border-0">
                    <td className="py-3 font-medium text-[#1A1A2E]">
                      {user.nom_complet || user.email || `#${user.id}`}
                    </td>
                    <td className="py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge(status)}`}>
                        {statusMap[status] ?? status}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-gray-500">{formatTime(user.created_at)}</td>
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

export default function DashboardAdmin() {
  const { lang } = useApp();
  const l = (lang === "ar" || lang === "en" || lang === "fr" ? lang : "fr") as Lang;

  const [users, setUsers] = useState<RhUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [company] = useState(() => getCurrentCompany());

  const load = async () => {
    setLoading(true);

    const params = new URLSearchParams({ role: "RH" });
    if (company) {
      params.set("nom_entreprise", company);
    }

    const response = await fetch(`${USERS_API_BASE}/?${params.toString()}`, {
      headers: authHeaders(),
    });

    const raw = response.ok ? await response.json() : [];
    const data: RhUser[] = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.results)
        ? raw.results
        : Array.isArray(raw?.items)
          ? raw.items
          : [];

    setUsers(data.filter((user) => (user.role || "").toUpperCase() === "RH"));
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const totalRh = users.length;
  const activeRh = users.filter((user) => (user.status || "").toUpperCase() === "ACTIVE").length;
  const suspendedRh = users.filter((user) => (user.status || "").toUpperCase() === "SUSPENDED").length;
  const newRhMonth = users.filter((user) => {
    if (!user.created_at) return false;
    const created = new Date(user.created_at);
    const now = new Date();
    return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
  }).length;

  const isArabic = l === "ar";

  return (
    <main className="flex-1 bg-[#f6f7fb] p-8" dir={isArabic ? "rtl" : "ltr"}>
      <PageHeader l={l} loading={loading} onRefresh={load} />

      <StatsGrid l={l} totalRh={totalRh} activeRh={activeRh} suspendedRh={suspendedRh} newRhMonth={newRhMonth} />

      <ChartsGrid users={users} />

      <RecentActivity users={users} />
    </main>
  );
}

