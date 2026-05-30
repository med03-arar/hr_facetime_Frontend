"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";

const ATTENDANCE_API_BASE =
  process.env.NEXT_PUBLIC_ATTENDANCE_API_BASE ?? `${API_ORIGIN}/api/v1/attendance`;

const LEAVES_API_BASE =
  process.env.NEXT_PUBLIC_LEAVES_API_BASE ?? `${API_ORIGIN}/api/v1/leaves`;

type EmployeeStats = {
  employee_name?: string;
  work_mode?: "ONSITE" | "TELEWORK" | "HYBRID";
  today_records: number;
  total_records: number;
  today_in?: string | null;
  today_out?: string | null;
  last_action?: string | null;
  last_action_at?: string | null;
  telework_records: number;
  onsite_records: number;
};

const COPY = {
  fr: {
    title: "Dashboard employé",
    subtitle: "Vos données réelles : pointage, congés et présence.",
    faceAttendance: "Pointage facial IN / OUT",
    onsiteInstruction: "Voir consignes pointage",
    workMode: "Mode de travail",
    todayIn: "Entrée aujourd’hui",
    todayOut: "Sortie aujourd’hui",
    totalAttendance: "Total pointages",
    leaves: "Congés",
    telework: "Télétravail",
    onsite: "Présentiel",
    lastAction: "Dernière action",
    lastDate: "Dernière date",
    loading: "Chargement...",
    refresh: "Actualiser",
  },
  en: {
    title: "Employee dashboard",
    subtitle: "Your real data: attendance, leave and presence.",
    faceAttendance: "Face Check IN / OUT",
    onsiteInstruction: "View attendance instructions",
    workMode: "Work mode",
    todayIn: "Today IN",
    todayOut: "Today OUT",
    totalAttendance: "Total attendance",
    leaves: "Leaves",
    telework: "Remote",
    onsite: "Onsite",
    lastAction: "Last action",
    lastDate: "Last date",
    loading: "Loading...",
    refresh: "Refresh",
  },
  ar: {
    title: "لوحة الموظف",
    subtitle: "بياناتك الحقيقية: الحضور، الإجازات، والحالة.",
    faceAttendance: "تسجيل الحضور بالوجه دخول / خروج",
    onsiteInstruction: "عرض تعليمات الحضور",
    workMode: "نمط العمل",
    todayIn: "دخول اليوم",
    todayOut: "خروج اليوم",
    totalAttendance: "إجمالي الحضور",
    leaves: "الإجازات",
    telework: "عن بعد",
    onsite: "حضوري",
    lastAction: "آخر حركة",
    lastDate: "آخر تاريخ",
    loading: "جارٍ التحميل...",
    refresh: "تحديث",
  },
} as const;

function headers(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export default function EmployeeDashboardPage() {
  const { lang } = useApp();
  const l = (lang as "fr" | "en" | "ar") || "fr";
  const t = COPY[l];
  const isArabic = l === "ar";

  const [stats, setStats] = useState<EmployeeStats | null>(null);
  const [leavesCount, setLeavesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);

    const [s, leavesResponse] = await Promise.all([
      fetch(`${ATTENDANCE_API_BASE}/me/stats`, { headers: headers() }),
      fetch(`${LEAVES_API_BASE}/`, { headers: headers() }).catch(() => null),
    ]);

    setStats(s.ok ? await s.json() : null);

    const leaves = leavesResponse && leavesResponse.ok ? await leavesResponse.json() : [];
    setLeavesCount(Array.isArray(leaves) ? leaves.length : 0);

    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const fmt = (v?: string | null) => {
    if (!v) return "—";
    return new Date(v).toLocaleString(l === "ar" ? "ar" : l === "en" ? "en-GB" : "fr-FR");
  };

  const workMode = stats?.work_mode || "ONSITE";

  return (
    <main
      className="min-h-screen bg-[#f6f8fc] px-6 py-8"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-[34px] border border-slate-200 bg-white p-8 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.22em] text-blue-600">
                {t.workMode}: {workMode}
              </p>

              <h1 className="mt-3 text-4xl font-black text-slate-950">
                {t.title}
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                {t.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={load}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700"
              >
                {t.refresh}
              </button>

              <a
                href="/dashboard-employees/pointage"
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white"
              >
                {workMode === "ONSITE" ? t.onsiteInstruction : t.faceAttendance}
              </a>
            </div>
          </div>

          {loading ? (
            <div className="mt-8 text-slate-400">{t.loading}</div>
          ) : (
            <div className="mt-8 grid gap-4 md:grid-cols-4">
              <Stat label={t.todayIn} value={fmt(stats?.today_in)} />
              <Stat label={t.todayOut} value={fmt(stats?.today_out)} />
              <Stat label={t.totalAttendance} value={stats?.total_records ?? 0} />
              <Stat label={t.leaves} value={leavesCount} />
              <Stat label={t.telework} value={stats?.telework_records ?? 0} />
              <Stat label={t.onsite} value={stats?.onsite_records ?? 0} />
              <Stat label={t.lastAction} value={stats?.last_action || "—"} />
              <Stat label={t.lastDate} value={fmt(stats?.last_action_at)} />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
      <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>
      <p className="mt-3 text-xl font-black text-slate-950">{value}</p>
    </div>
  );
}
