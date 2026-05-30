"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { authHeaders, resolveCurrentEmployee, type SessionUser } from "@/lib/sessionUser";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const ATTENDANCE_API_BASE =
  process.env.NEXT_PUBLIC_ATTENDANCE_API_BASE ?? `${API_ORIGIN}/api/v1/attendance`;
const LEAVES_API_BASE =
  process.env.NEXT_PUBLIC_LEAVES_API_BASE ?? `${API_ORIGIN}/api/v1/leaves`;

type AttendanceRecord = {
  id: number;
  action: "IN" | "OUT";
  work_mode: string;
  created_at?: string;
};

type LeaveRecord = {
  id: number;
  type?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
};

const COPY = {
  fr: {
    title: "Mes absences",
    present: "Jours présents",
    absent: "Jours absents",
    leave: "Jours de congé",
    loading: "Chargement...",
    reconnect: "Utilisateur introuvable. Reconnectez-vous.",
    legendPresent: "Présent",
    legendAbsent: "Absent",
    legendLeave: "Congé",
    weekend: "WE",
    today: "Aujourd’hui",
  },
  en: {
    title: "My absences",
    present: "Present days",
    absent: "Absent days",
    leave: "Leave days",
    loading: "Loading...",
    reconnect: "User not found. Please reconnect.",
    legendPresent: "Present",
    legendAbsent: "Absent",
    legendLeave: "Leave",
    weekend: "WE",
    today: "Today",
  },
  ar: {
    title: "غياباتي",
    present: "أيام الحضور",
    absent: "أيام الغياب",
    leave: "أيام الإجازة",
    loading: "جارٍ التحميل...",
    reconnect: "المستخدم غير موجود. أعد تسجيل الدخول.",
    legendPresent: "حاضر",
    legendAbsent: "غائب",
    legendLeave: "إجازة",
    weekend: "عطلة",
    today: "اليوم",
  },
} as const;

function ymd(date: Date) {
  return date.toISOString().slice(0, 10);
}

function eachDay(start: string, end: string) {
  const days = new Set<string>();
  const s = new Date(start);
  const e = new Date(end);

  for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
    days.add(ymd(d));
  }

  return days;
}

export default function EmployeeAbsencesPage() {
  const { lang } = useApp();
  const l = (lang as "fr" | "en" | "ar") || "fr";
  const t = COPY[l];
  const isArabic = l === "ar";

  const [user, setUser] = useState<SessionUser | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();

  const load = async () => {
    setLoading(true);

    const resolved = await resolveCurrentEmployee();
    setUser(resolved);

    if (!resolved?.id) {
      setLoading(false);
      return;
    }

    const [attendanceRes, leavesRes] = await Promise.all([
      fetch(`${ATTENDANCE_API_BASE}/me?limit=500`, { headers: authHeaders() }),
      fetch(`${LEAVES_API_BASE}/?employee_id=${resolved.id}`, { headers: authHeaders() }),
    ]);

    setRecords(attendanceRes.ok ? await attendanceRes.json() : []);
    setLeaves(leavesRes.ok ? await leavesRes.json() : []);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const computed = useMemo(() => {
    const presentDays = new Set<string>();

    records.forEach((record) => {
      if (!record.created_at) return;
      if (record.action !== "IN") return;

      const d = new Date(record.created_at);

      if (d.getMonth() === month && d.getFullYear() === year) {
        presentDays.add(ymd(d));
      }
    });

    const leaveDays = new Set<string>();

    leaves.forEach((leave) => {
      if (!leave.start_date || !leave.end_date) return;
      if ((leave.status || "").toUpperCase() === "REJECTED") return;

      eachDay(leave.start_date, leave.end_date).forEach((day) => {
        const d = new Date(day);
        if (d.getMonth() === month && d.getFullYear() === year) {
          leaveDays.add(day);
        }
      });
    });

    const absentDays = new Set<string>();
    const todayDate = now.getDate();

    for (let day = 1; day <= todayDate; day++) {
      const d = new Date(year, month, day);
      const key = ymd(d);
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;

      if (!isWeekend && !presentDays.has(key) && !leaveDays.has(key)) {
        absentDays.add(key);
      }
    }

    return { presentDays, leaveDays, absentDays };
  }, [records, leaves, month, year]);

  const monthDays = new Date(year, month + 1, 0).getDate();
  const firstDay = new Date(year, month, 1).getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const cells = Array.from({ length: offset + monthDays }, (_, i) => i - offset + 1);

  const monthLabel = now.toLocaleDateString(l === "ar" ? "ar" : l === "en" ? "en-GB" : "fr-FR", {
    month: "long",
    year: "numeric",
  });

  if (loading) {
    return <main className="p-8 text-slate-400">{t.loading}</main>;
  }

  if (!user?.id) {
    return <main className="p-8 text-rose-600">{t.reconnect}</main>;
  }

  return (
    <main className="min-h-screen bg-[#f6f8fc] px-6 py-8" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-[30px] border border-slate-200 bg-white p-8 shadow-lg">
          <div className="flex items-center gap-5">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-600 text-4xl font-black text-white">
              {(user.nom_complet || user.email || "U").slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900">{user.nom_complet || user.email}</h1>
              <p className="mt-1 text-sm uppercase text-slate-500">{user.role || "EMPLOYEE"}</p>
              <p className="mt-1 text-sm text-slate-400">{user.dept || "—"}</p>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <Stat label={t.present} value={computed.presentDays.size} tone="green" />
            <Stat label={t.absent} value={computed.absentDays.size} tone="red" />
            <Stat label={t.leave} value={computed.leaveDays.size} tone="amber" />
          </div>
        </section>

        <section className="rounded-[30px] border border-slate-200 bg-white p-8 shadow-lg">
          <h2 className="text-2xl font-black capitalize text-slate-900">{monthLabel}</h2>

          <div className="mt-8 grid grid-cols-7 gap-2 text-center text-sm font-semibold text-slate-400">
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-7 gap-2">
            {cells.map((day, index) => {
              if (day <= 0) return <div key={index} />;

              const d = new Date(year, month, day);
              const key = ymd(d);
              const weekend = d.getDay() === 0 || d.getDay() === 6;
              const today = day === now.getDate();

              const state = computed.leaveDays.has(key)
                ? "leave"
                : computed.presentDays.has(key)
                  ? "present"
                  : computed.absentDays.has(key)
                    ? "absent"
                    : weekend
                      ? "weekend"
                      : "neutral";

              const cls =
                state === "present"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : state === "absent"
                    ? "border-rose-200 bg-rose-50 text-rose-700"
                    : state === "leave"
                      ? "border-amber-200 bg-amber-50 text-amber-700"
                      : state === "weekend"
                        ? "border-slate-100 bg-slate-50 text-slate-400"
                        : "border-slate-100 bg-white text-slate-600";

              return (
                <div key={key} className={`min-h-[78px] rounded-xl border p-3 ${cls} ${today ? "ring-2 ring-blue-500" : ""}`}>
                  <div className="font-semibold">{day}</div>
                  <div className="mt-3 text-lg font-black">
                    {state === "present" ? "×" : state === "absent" ? "×" : state === "leave" ? "●" : state === "weekend" ? t.weekend : ""}
                  </div>
                  {today ? <div className="text-[10px] font-bold text-blue-600">{t.today}</div> : null}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm text-slate-500">
            <span className="font-semibold text-emerald-600">× {t.legendPresent}</span>
            <span className="font-semibold text-rose-600">× {t.legendAbsent}</span>
            <span className="font-semibold text-amber-600">× {t.legendLeave}</span>
          </div>
        </section>
      </div>
    </main>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: "green" | "red" | "amber" }) {
  const cls =
    tone === "green"
      ? "text-emerald-600"
      : tone === "red"
        ? "text-rose-600"
        : "text-amber-600";

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6">
      <p className="text-sm font-bold text-slate-500">{label}</p>
      <p className={`mt-4 text-4xl font-black ${cls}`}>{value}</p>
    </div>
  );
}
