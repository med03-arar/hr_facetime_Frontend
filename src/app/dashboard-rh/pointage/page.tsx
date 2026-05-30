"use client";

import SubscriptionLock from "@/components/subscription/SubscriptionLock";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const ATTENDANCE_API_BASE = process.env.NEXT_PUBLIC_ATTENDANCE_API_BASE ?? `${API_ORIGIN}/api/v1/attendance`;

type AttendanceRecord = {
  id: number;
  employee_id: number;
  employee_name?: string;
  employee_email?: string;
  department?: string;
  action: "IN" | "OUT";
  work_mode: "ONSITE" | "TELEWORK";
  method: string;
  created_at?: string;
};

type TodayStats = {
  total_records: number;
  checked_in: number;
  checked_out: number;
  onsite: number;
  telework: number;
};

function getAuthHeaders(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function getCompany() {
  try {
    const raw = localStorage.getItem("current_user") || localStorage.getItem("user");
    if (!raw) return "";
    return JSON.parse(raw).nom_entreprise || "";
  } catch {
    return "";
  }
}

export default function RhPointagePage() {
  const { lang } = useApp();
  const isArabic = lang === "ar";

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [stats, setStats] = useState<TodayStats | null>(null);
  const [filter, setFilter] = useState<"ALL" | "ONSITE" | "TELEWORK">("ALL");
  const [loading, setLoading] = useState(true);

  const company = useMemo(() => getCompany(), []);

  const load = async () => {
    setLoading(true);

    const params = new URLSearchParams();
    params.set("limit", "200");
    if (company) params.set("company", company);
    if (filter !== "ALL") params.set("work_mode", filter);

    const [r1, r2] = await Promise.all([
      fetch(`${ATTENDANCE_API_BASE}/?${params.toString()}`, { headers: getAuthHeaders() }),
      fetch(`${ATTENDANCE_API_BASE}/stats/today${company ? `?company=${encodeURIComponent(company)}` : ""}`, { headers: getAuthHeaders() }),
    ]);

    setRecords(r1.ok ? await r1.json() : []);
    setStats(r2.ok ? await r2.json() : null);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [filter]);

  return (
    <SubscriptionLock>
    <main className="min-h-screen bg-[#f6f8fc] px-6 py-8" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="rounded-[30px] border border-slate-200 bg-white p-8 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">Pointage dynamique</h1>
              <p className="mt-2 text-sm text-slate-500">Données réelles depuis attendance_records.</p>
            </div>

            <div className="flex flex-wrap gap-3">
              {["ALL", "ONSITE", "TELEWORK"].map((x) => (
                <button key={x} onClick={() => setFilter(x as "ALL" | "ONSITE" | "TELEWORK")} className={`rounded-xl px-4 py-2 text-sm font-bold ${filter === x ? "bg-blue-600 text-white" : "border border-slate-200 text-slate-600"}`}>
                  {x}
                </button>
              ))}
              <button onClick={load} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">Refresh</button>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-5">
            <Stat label="Total" value={stats?.total_records || 0} />
            <Stat label="IN" value={stats?.checked_in || 0} />
            <Stat label="OUT" value={stats?.checked_out || 0} />
            <Stat label="Onsite" value={stats?.onsite || 0} />
            <Stat label="Telework" value={stats?.telework || 0} />
          </div>
        </section>

        <section className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-lg">
          {loading ? (
            <div className="p-10 text-center text-slate-400">Loading...</div>
          ) : records.length === 0 ? (
            <div className="p-10 text-center text-slate-400">Aucun pointage trouvé.</div>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-4">Employé</th>
                  <th className="px-5 py-4">Département</th>
                  <th className="px-5 py-4">Action</th>
                  <th className="px-5 py-4">Mode</th>
                  <th className="px-5 py-4">Méthode</th>
                  <th className="px-5 py-4">Date</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="px-5 py-4 font-bold">{r.employee_name || `#${r.employee_id}`}<div className="text-xs font-normal text-slate-400">{r.employee_email}</div></td>
                    <td className="px-5 py-4">{r.department || "—"}</td>
                    <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${r.action === "IN" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>{r.action}</span></td>
                    <td className="px-5 py-4">{r.work_mode}</td>
                    <td className="px-5 py-4">{r.method}</td>
                    <td className="px-5 py-4">{r.created_at ? new Date(r.created_at).toLocaleString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </main>
    </SubscriptionLock>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-5">
      <p className="text-xs font-bold uppercase text-slate-400">{label}</p>
      <p className="mt-3 text-3xl font-black text-slate-900">{value}</p>
    </div>
  );
}