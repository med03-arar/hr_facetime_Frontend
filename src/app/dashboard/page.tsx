"use client";

import { useApp } from "@/context/AppContext";

// ─── Types ───────────────────────────────────────────────────────────────────
interface User {
  email: string;
  role: string;
}

type Lang = "fr" | "en" | "ar";

const dashboardText: Record<Lang, Record<string, string>> = {
  fr: {
    "brand.subtitle": "Systeme RH Intelligent",
    "nav.dashboard": "Dashboard",
    "nav.checkin": "Pointage",
    "nav.employes": "Employes",
    "nav.historique": "Historique et Rapports",
    "nav.conges": "Gestion Conges",
    "nav.absences": "Gestion Absences",
    "nav.primes": "Gestion Primes",
    "nav.salaires": "Gestion Salaires",
    "nav.documents": "Validation Documents",
    "logout": "Deconnexion",
    "header.title": "Dashboard",
    "header.welcome": "Bienvenue",
    "stats.totalEmployees": "Total Employes",
    "stats.presentToday": "Presents Aujourd'hui",
    "stats.absentToday": "Absents Aujourd'hui",
    "stats.lateArrivals": "Retards",
    "stats.totalTrend": "+5 depuis le mois dernier",
    "stats.presentRate": "90.9% taux de presence",
    "stats.absentTrend": "-2 depuis hier",
    "stats.lateRate": "4.8% du total",
    "chart.weekly.title": "Vue Hebdomadaire des Presences",
    "chart.weekly.subtitle": "Presences, absences et retards par jour",
    "legend.present": "Present",
    "legend.absent": "Absent",
    "legend.late": "Retard",
    "chart.departments.title": "Employes par Departement",
    "chart.departments.subtitle": "Distribution des equipes",
    "activity.title": "Activite Recente",
    "activity.subtitle": "Etat du pointage des employes aujourd'hui",
    "table.employee": "Employe",
    "table.department": "Departement",
    "table.status": "Statut",
    "table.time": "Heure",
    "status.present": "Present",
    "status.absent": "Absent",
    "status.late": "Retard",
  },
  en: {
    "brand.subtitle": "Smart HR System",
    "nav.dashboard": "Dashboard",
    "nav.checkin": "Check In/Out",
    "nav.employes": "Employees",
    "nav.historique": "History and Reports",
    "nav.conges": "Leave Management",
    "nav.absences": "Absence Management",
    "nav.primes": "Bonus Management",
    "nav.salaires": "Salary Management",
    "nav.documents": "Document Validation",
    "logout": "Logout",
    "header.title": "Dashboard",
    "header.welcome": "Welcome",
    "stats.totalEmployees": "Total Employees",
    "stats.presentToday": "Present Today",
    "stats.absentToday": "Absent Today",
    "stats.lateArrivals": "Late Arrivals",
    "stats.totalTrend": "+5 from last month",
    "stats.presentRate": "90.9% attendance rate",
    "stats.absentTrend": "-2 from yesterday",
    "stats.lateRate": "4.8% of total",
    "chart.weekly.title": "Weekly Attendance Overview",
    "chart.weekly.subtitle": "Daily attendance, absences and late arrivals",
    "legend.present": "Present",
    "legend.absent": "Absent",
    "legend.late": "Late",
    "chart.departments.title": "Employees by Department",
    "chart.departments.subtitle": "Distribution across departments",
    "activity.title": "Recent Activity",
    "activity.subtitle": "Today's employee check-in status",
    "table.employee": "Employee",
    "table.department": "Department",
    "table.status": "Status",
    "table.time": "Time",
    "status.present": "Present",
    "status.absent": "Absent",
    "status.late": "Late",
  },
  ar: {
    "brand.subtitle": "نظام موارد بشرية ذكي",
    "nav.dashboard": "لوحة التحكم",
    "nav.checkin": "تسجيل الحضور",
    "nav.employes": "الموظفون",
    "nav.historique": "السجل والتقارير",
    "nav.conges": "ادارة الاجازات",
    "nav.absences": "ادارة الغيابات",
    "nav.primes": "ادارة المكافات",
    "nav.salaires": "ادارة الرواتب",
    "nav.documents": "التحقق من الوثائق",
    "logout": "تسجيل الخروج",
    "header.title": "لوحة التحكم",
    "header.welcome": "مرحبا",
    "stats.totalEmployees": "اجمالي الموظفين",
    "stats.presentToday": "الحضور اليوم",
    "stats.absentToday": "الغياب اليوم",
    "stats.lateArrivals": "المتاخرون",
    "stats.totalTrend": "+5 مقارنة بالشهر الماضي",
    "stats.presentRate": "90.9% نسبة الحضور",
    "stats.absentTrend": "-2 مقارنة بالامس",
    "stats.lateRate": "4.8% من الاجمالي",
    "chart.weekly.title": "نظرة اسبوعية على الحضور",
    "chart.weekly.subtitle": "الحضور والغياب والتاخر يوميا",
    "legend.present": "حاضر",
    "legend.absent": "غائب",
    "legend.late": "متاخر",
    "chart.departments.title": "الموظفون حسب القسم",
    "chart.departments.subtitle": "توزيع الموظفين على الاقسام",
    "activity.title": "النشاط الاخير",
    "activity.subtitle": "حالة تسجيل حضور الموظفين اليوم",
    "table.employee": "الموظف",
    "table.department": "القسم",
    "table.status": "الحالة",
    "table.time": "الوقت",
    "status.present": "حاضر",
    "status.absent": "غائب",
    "status.late": "متاخر",
  },
};

function dt(lang: Lang, key: string) {
  return dashboardText[lang][key] ?? dashboardText.fr[key] ?? key;
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  title, value, sub, subColor, icon, iconColor,
}: {
  title: string; value: string | number; sub: string; subColor: string;
  icon: React.ReactNode; iconColor: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-500 font-medium">{title}</span>
        <span className={`${iconColor}`}>{icon}</span>
      </div>
      <div className="text-4xl font-bold text-[#1A1A2E]">{value}</div>
      <div className={`text-sm font-medium ${subColor}`}>{sub}</div>
    </div>
  );
}

// ─── Bar Chart ────────────────────────────────────────────────────────────────
const weekData = [
  { day: "Mon", present: 135, absent: 5,  late: 15 },
  { day: "Tue", present: 140, absent: 8,  late: 17 },
  { day: "Wed", present: 138, absent: 6,  late: 16 },
  { day: "Thu", present: 142, absent: 4,  late: 18 },
  { day: "Fri", present: 137, absent: 7,  late: 16 },
  { day: "Sat", present: 120, absent: 10, late: 15 },
];

function BarChart() {
  const { lang } = useApp();
  const l = lang as Lang;
  const max = 165;
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="mb-1 text-base font-semibold text-[#1A1A2E]">{dt(l, "chart.weekly.title")}</div>
      <div className="mb-5 text-sm text-gray-400">{dt(l, "chart.weekly.subtitle")}</div>
      <div className="flex items-end gap-3 h-48">
        {/* Y axis */}
        <div className="flex flex-col justify-between h-full text-xs text-gray-400 pr-1 text-right">
          {[160, 120, 80, 40, 0].map(v => <span key={v}>{v}</span>)}
        </div>
        {/* Bars */}
        {weekData.map((d) => (
          <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full flex flex-col-reverse gap-0.5" style={{ height: "160px" }}>
              {/* Present */}
              <div
                className="w-full rounded-t-sm"
                style={{
                  height: `${(d.present / max) * 160}px`,
                  background: "#f59e0b",
                }}
              />
            </div>
            <span className="text-xs text-gray-400 mt-1">{d.day}</span>
          </div>
        ))}
      </div>
      {/* Legend */}
      <div className="flex items-center gap-5 mt-4">
        {[
          { color: "#22c55e", label: dt(l, "legend.present") },
          { color: "#ef4444", label: dt(l, "legend.absent") },
          { color: "#f59e0b", label: dt(l, "legend.late") },
        ].map(l => (
          <div key={l.label} className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="w-3 h-3 rounded-sm inline-block" style={{ background: l.color }} />
            {l.label}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Pie Chart (SVG) ──────────────────────────────────────────────────────────
const depts = [
  { name: "Engineering", pct: 27, color: "#3b82f6" },
  { name: "Operations",  pct: 30, color: "#8b5cf6" },
  { name: "Sales",       pct: 18, color: "#22c55e" },
  { name: "Marketing",   pct: 15, color: "#f59e0b" },
  { name: "HR",          pct:  9, color: "#ef4444" },
];

function PieChart() {
  const { lang } = useApp();
  const l = lang as Lang;
  const cx = 100, cy = 100, r = 80;
  let cum = 0;
  const slices = depts.map((d) => {
    const start = cum;
    cum += d.pct;
    const a1 = (start / 100) * 2 * Math.PI - Math.PI / 2;
    const a2 = (cum  / 100) * 2 * Math.PI - Math.PI / 2;
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    const large = d.pct > 50 ? 1 : 0;
    const mid = (a1 + a2) / 2;
    const lx = cx + (r + 28) * Math.cos(mid);
    const ly = cy + (r + 28) * Math.sin(mid);
    return { ...d, path: `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large},1 ${x2},${y2} Z`, lx, ly };
  });

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="mb-1 text-base font-semibold text-[#1A1A2E]">{dt(l, "chart.departments.title")}</div>
      <div className="mb-5 text-sm text-gray-400">{dt(l, "chart.departments.subtitle")}</div>
      <div className="flex justify-center">
        <svg viewBox="0 0 200 200" width="260" height="260">
          {slices.map((s) => (
            <g key={s.name}>
              <path d={s.path} fill={s.color} stroke="white" strokeWidth="2" />
              <text x={s.lx} y={s.ly} textAnchor="middle" dominantBaseline="middle"
                fontSize="9" fill={s.color} fontWeight="600">
                {s.name} {s.pct}%
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

// ─── Recent Activity Table ────────────────────────────────────────────────────
const recentActivity = [
  { name: "Alice Martin",   dept: "Engineering", status: "Present", time: "08:02" },
  { name: "Bob Dupont",     dept: "Sales",       status: "Late",    time: "09:15" },
  { name: "Claire Benali",  dept: "HR",          status: "Absent",  time: "—"     },
  { name: "David Morel",    dept: "Operations",  status: "Present", time: "07:58" },
  { name: "Emma Rousseau",  dept: "Marketing",   status: "Present", time: "08:10" },
  { name: "François Petit", dept: "Engineering", status: "Late",    time: "09:30" },
];

function statusBadge(s: string) {
  const map: Record<string, string> = {
    Present: "bg-green-50 text-green-700 border border-green-200",
    Late:    "bg-amber-50 text-amber-700 border border-amber-200",
    Absent:  "bg-red-50   text-red-700   border border-red-200",
  };
  return map[s] ?? "";
}

function RecentActivity() {
  const { lang } = useApp();
  const l = lang as Lang;
  const statusMap: Record<string, string> = {
    Present: dt(l, "status.present"),
    Absent: dt(l, "status.absent"),
    Late: dt(l, "status.late"),
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="mb-1 text-base font-semibold text-[#1A1A2E]">{dt(l, "activity.title")}</div>
      <div className="mb-5 text-sm text-gray-400">{dt(l, "activity.subtitle")}</div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-gray-400 border-b border-gray-100">
              <th className="text-left pb-3 font-medium">{dt(l, "table.employee")}</th>
              <th className="text-left pb-3 font-medium">{dt(l, "table.department")}</th>
              <th className="text-left pb-3 font-medium">{dt(l, "table.status")}</th>
              <th className="text-left pb-3 font-medium">{dt(l, "table.time")}</th>
            </tr>
          </thead>
          <tbody>
            {recentActivity.map((r) => (
              <tr key={r.name} className="border-b border-gray-50 last:border-0">
                <td className="py-3 font-medium text-[#1A1A2E]">{r.name}</td>
                <td className="py-3 text-gray-500">{r.dept}</td>
                <td className="py-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadge(r.status)}`}>
                    {statusMap[r.status] ?? r.status}
                  </span>
                </td>
                <td className="py-3 text-gray-500 font-mono">{r.time}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────
export default function Dashboard() {
  const { lang } = useApp();
  const l = lang as Lang;

  return (
    <main className="flex-1 p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#1A1A2E]">{dt(l, "header.title")}</h1>
          <p className="text-sm text-gray-400 mt-1">
            {dt(l, "header.welcome")} · {new Date().toLocaleDateString(l === "fr" ? "fr-FR" : l === "ar" ? "ar-MA" : "en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-4 gap-5 mb-6">
          <StatCard
            title={dt(l, "stats.totalEmployees")}
            value={165}
            sub={`↑ ${dt(l, "stats.totalTrend")}`}
            subColor="text-green-500"
            iconColor="text-blue-400"
            icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="9" cy="7" r="4"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 20c0-3-1.8-5.5-5-6"/></svg>}
          />
          <StatCard
            title={dt(l, "stats.presentToday")}
            value={150}
            sub={dt(l, "stats.presentRate")}
            subColor="text-green-500"
            iconColor="text-green-400"
            icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/><path d="M16 11l2 2 4-4" strokeWidth="2.2"/></svg>}
          />
          <StatCard
            title={dt(l, "stats.absentToday")}
            value={7}
            sub={`↓ ${dt(l, "stats.absentTrend")}`}
            subColor="text-red-400"
            iconColor="text-red-400"
            icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/><line x1="17" y1="17" x2="22" y2="22" strokeWidth="2.2"/></svg>}
          />
          <StatCard
            title={dt(l, "stats.lateArrivals")}
            value={8}
            sub={dt(l, "stats.lateRate")}
            subColor="text-amber-500"
            iconColor="text-amber-400"
            icon={<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-5 gap-5 mb-6">
          <div className="col-span-3"><BarChart /></div>
          <div className="col-span-2"><PieChart /></div>
        </div>

        {/* Recent Activity */}
        <RecentActivity />
    </main>
  );
}
