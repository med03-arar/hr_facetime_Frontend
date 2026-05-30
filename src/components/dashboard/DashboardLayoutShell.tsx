"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import LanguageSelector from "@/components/LanguageSelector";
import { useApp } from "@/context/AppContext";
import {
  getDashboardPathByRole,
  normalizeUserRole,
  type NormalizedRole,
} from "@/lib/roleRouting";
import logoLight from "../../../img/Logo.png";
import logoDark from "../../../img/Logosombre.png";

const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";

const FACE_API_BASE =
  process.env.NEXT_PUBLIC_FACE_API_BASE ?? `${API_ORIGIN}/api/v1/visage`;

const USERS_API_BASE =
  process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;

type Lang = "fr" | "en" | "ar";

type StoredUser = {
  email: string;
  role: string;
  nom_complet?: string;
  full_name?: string;
  name?: string;
  avatar_url?: string;
};

type BasicUser = {
  email?: string;
  nom_complet?: string;
  full_name?: string;
  name?: string;
};

const dashboardText: Record<Lang, Record<string, string>> = {
  fr: {
    "brand.subtitle": "Systeme RH Intelligent",
    "nav.dashboard": "Dashboard",
    "nav.overview": "Vue d'Ensemble",
    "nav.userManagement": "Gestion RH",
    "nav.settings": "Configuration",
    "nav.checkin": "Pointage",
    "nav.employes": "Employes",
    "nav.historique": "Historique et Rapports",
    "nav.conges": "Gestion Conges",
    "nav.absences": "Gestion Absences",
    "nav.primes": "Gestion Primes",
    "nav.salaires": "Gestion Salaires",
    "nav.payFees": "Payer Frais",
    "nav.documents": "Validation Documents",
    "nav.cameraConfig": "Configuration Caméras",
    "nav.paymentProof": "Preuves de Paiement",
    "nav.paymentApprovals": "Validation Paiements",
    logout: "Deconnexion",
    "nav.profile": "Mon Profil",
    "nav.mySalary": "Mon Salaire",
    "nav.myBonuses": "Mes Primes",
    "nav.myAbsences": "Mes Absences",
    "nav.requestLeave": "Demande de Congé",
    "nav.myDocuments": "Mes Documents",
    "nav.employeeAttendance": "Pointage facial",
    "nav.attendanceHistory": "Historique pointage",
  },
  en: {
    "brand.subtitle": "Smart HR System",
    "nav.dashboard": "Dashboard",
    "nav.overview": "Overview",
    "nav.userManagement": "User Management",
    "nav.settings": "Settings",
    "nav.checkin": "Check In/Out",
    "nav.employes": "Employees",
    "nav.historique": "History and Reports",
    "nav.conges": "Leave Management",
    "nav.absences": "Absence Management",
    "nav.primes": "Bonus Management",
    "nav.salaires": "Salary Management",
    "nav.payFees": "Pay Fees",
    "nav.documents": "Document Validation",
    "nav.cameraConfig": "Camera Setup",
    "nav.paymentProof": "Payment Proofs",
    "nav.paymentApprovals": "Payment Approvals",
    logout: "Logout",
    "nav.profile": "My Profile",
    "nav.mySalary": "My Salary",
    "nav.myBonuses": "My Bonuses",
    "nav.myAbsences": "My Absences",
    "nav.requestLeave": "Request Leave",
    "nav.myDocuments": "My Documents",
    "nav.employeeAttendance": "Face attendance",
    "nav.attendanceHistory": "Attendance history",
  },
  ar: {
    "brand.subtitle": "نظام موارد بشرية ذكي",
    "nav.dashboard": "لوحة التحكم",
    "nav.overview": "نظرة عامة",
    "nav.userManagement": "إدارة المستخدمين",
    "nav.settings": "الإعدادات",
    "nav.checkin": "تسجيل الحضور",
    "nav.employes": "الموظفون",
    "nav.historique": "السجل والتقارير",
    "nav.conges": "ادارة الاجازات",
    "nav.absences": "ادارة الغيابات",
    "nav.primes": "ادارة المكافات",
    "nav.salaires": "ادارة الرواتب",
    "nav.payFees": "دفع الرسوم",
    "nav.documents": "التحقق من الوثائق",
    "nav.cameraConfig": "إعداد الكاميرات",
    "nav.paymentProof": "إثباتات الدفع",
    "nav.paymentApprovals": "مراجعة الدفعات",
    logout: "تسجيل الخروج",
    "nav.profile": "ملفي",
    "nav.mySalary": "راتبي",
    "nav.myBonuses": "مكافآتي",
    "nav.myAbsences": "غياباتى",
    "nav.requestLeave": "طلب إجازة",
    "nav.myDocuments": "مستنداتي",
    "nav.employeeAttendance": "تسجيل الحضور بالوجه",
    "nav.attendanceHistory": "سجل الحضور",
  },
};

function dt(lang: Lang, key: string) {
  return dashboardText[lang][key] ?? dashboardText.fr[key] ?? key;
}

function NavIcon({ type }: { type: string }) {
  const cls = "w-[18px] h-[18px] flex-shrink-0";

  switch (type) {
    case "grid":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );

    case "checkin":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
          <path d="M16 12l2 2 4-4" strokeWidth="2" />
        </svg>
      );

    case "users":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="9" cy="7" r="4" />
          <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          <path d="M21 20c0-3-1.8-5.5-5-6" />
        </svg>
      );

    case "history":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l4 2" />
        </svg>
      );

    case "calendar":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );

    case "absence":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
          <line x1="17" y1="17" x2="22" y2="22" strokeWidth="2" />
        </svg>
      );

    case "salary":
    case "dollar":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <line x1="12" y1="1" x2="12" y2="23" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      );

    case "fees":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M20 12v-2a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4" />
          <line x1="6" y1="9" x2="6" y2="9.01" />
          <circle cx="17" cy="15" r="2" />
        </svg>
      );

    case "doc":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      );

    default:
      return null;
  }
}

export default function DashboardLayoutShell({
  children,
  basePath,
  allowedRoles,
}: {
  children: React.ReactNode;
  basePath: string;
  allowedRoles: NormalizedRole[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { lang, theme, toggleTheme } = useApp();

  const logo = theme === "dark" ? logoDark : logoLight;
  const l = lang as Lang;
  const isAdminDashboard = basePath === "/dashboard-admin";
  const isArabic = l === "ar";

  const [user, setUser] = useState<StoredUser | null>(null);

  const displayName =
    user?.nom_complet ?? user?.full_name ?? user?.name ?? "Utilisateur";

  const navItems = useMemo(() => {
    if (isAdminDashboard) {
      return [
        {
          key: "overview",
          labelKey: "nav.overview",
          icon: "grid",
          href: basePath,
        },
        {
          key: "users",
          labelKey: "nav.userManagement",
          icon: "users",
          href: `${basePath}/gestion-utilisateurs`,
        },
        
       
      ];
    }

    if (basePath === "/dashboard-employees") {
      return [
        {
          key: "employee-pointage",
          labelKey: "nav.employeeAttendance",
          icon: "checkin",
          href: `${basePath}/pointage`,
        },
        {
          key: "profile",
          labelKey: "nav.profile",
          icon: "users",
          href: `${basePath}/mon-profil`,
        },
        {
          key: "salaires",
          labelKey: "nav.mySalary",
          icon: "salary",
          href: `${basePath}/mon-salaire`,
        },
        {
          key: "absences",
          labelKey: "nav.myAbsences",
          icon: "absence",
          href: `${basePath}/mes-absences`,
        },
        {
          key: "conges",
          labelKey: "nav.requestLeave",
          icon: "calendar",
          href: `${basePath}/demande-de-conge`,
        },
        {
          key: "documents",
          labelKey: "nav.myDocuments",
          icon: "doc",
          href: `${basePath}/mes-documents`,
        },

      ];
    }

    const defaultNav = [
      {
        key: "dashboard",
        labelKey: "nav.dashboard",
        icon: "grid",
        href: basePath,
      },
     
      {
        key: "employes",
        labelKey: "nav.employes",
        icon: "users",
        href: `${basePath}/employes`,
      },
      {
        key: "historique",
        labelKey: "nav.historique",
        icon: "history",
        href: `${basePath}/historique`,
      },
      {
        key: "conges",
        labelKey: "nav.conges",
        icon: "calendar",
        href: `${basePath}/conges`,
      },
      {
        key: "absences",
        labelKey: "nav.absences",
        icon: "absence",
        href: `${basePath}/absences`,
      },
      {
        key: "salaires",
        labelKey: "nav.salaires",
        icon: "salary",
        href: `${basePath}/salaires`,
      },
      {
        key: "documents",
        labelKey: "nav.documents",
        icon: "doc",
        href: `${basePath}/documents`,
      },
      {
        key: "payFees",
        labelKey: "nav.paymentProof",
        icon: "fees",
        href: `${basePath}/payer-frais`,
      },
      {
        key: "cameraConfig",
        labelKey: "nav.cameraConfig",
        icon: "doc",
        href: `${basePath}/configuration-cameras`,
      },
    ];

    if (basePath === "/dashboard-rh") {
      return defaultNav.filter((item) => item.key !== "absences" && item.key !== "payFees");
    }

    return defaultNav;
  }, [basePath, isAdminDashboard]);

  const active =
    navItems.find((item) => pathname === item.href)?.key ?? "dashboard";

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const storedUser = localStorage.getItem("user");
    const currentUser = localStorage.getItem("current_user");

    if (!token || (!storedUser && !currentUser)) {
      router.replace("/connexion");
      return;
    }

    try {
      const parsedSource = (currentUser ?? storedUser) as string;
      const parsed = JSON.parse(parsedSource) as StoredUser;
      const normalizedRole = normalizeUserRole(parsed.role);

      if (!allowedRoles.includes(normalizedRole)) {
        router.replace(getDashboardPathByRole(normalizedRole));
        return;
      }

      setUser({ ...parsed, role: normalizedRole });

      if (!parsed.nom_complet && !parsed.full_name && !parsed.name && parsed.email) {
        void fetch(`${USERS_API_BASE}/`)
          .then((response) => (response.ok ? response.json() : null))
          .then((data: unknown) => {
            const records: BasicUser[] = Array.isArray(data)
              ? data
              : Array.isArray((data as { results?: unknown[] })?.results)
                ? ((data as { results: BasicUser[] }).results)
                : Array.isArray((data as { items?: unknown[] })?.items)
                  ? ((data as { items: BasicUser[] }).items)
                  : Array.isArray((data as { data?: unknown[] })?.data)
                    ? ((data as { data: BasicUser[] }).data)
                    : [];

            const matched = records.find(
              (item) =>
                item.email?.toLowerCase() === parsed.email.toLowerCase(),
            );

            const resolvedName =
              matched?.nom_complet ??
              matched?.full_name ??
              matched?.name ??
              "";

            if (resolvedName) {
              const nextUser = {
                ...parsed,
                role: normalizedRole,
                nom_complet: resolvedName,
              };

              setUser(nextUser);
              localStorage.setItem("user", JSON.stringify(nextUser));
              localStorage.setItem("current_user", JSON.stringify(nextUser));
            }
          })
          .catch(() => undefined);
      }
    } catch {
      router.replace("/connexion");
    }
  }, [allowedRoles, router]);

  useEffect(() => {
    const ensureFace = async () => {
      if (!user || normalizeUserRole(user.role) !== "EMPLOYEE") return;

      try {
        const token = localStorage.getItem("access_token");
        if (!token) return;

        const res = await fetch(`${FACE_API_BASE}/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = res.ok ? await res.json() : null;

        if (!data?.registered) {
          router.replace("/employee-face-setup");
        }
      } catch {
        // Silent guard: if API fails, do not destroy navigation.
      }
    };

    if (!pathname.startsWith("/dashboard-employees")) return;

    void ensureFace();
  }, [pathname, router, user]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    localStorage.removeItem("current_user");
    router.replace("/connexion");
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin w-8 h-8 border-4 border-[#6C63FF] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div
      className="flex min-h-screen bg-[#f8f9fc] font-sans"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <aside
        className={`w-64 bg-white flex flex-col py-6 px-4 fixed inset-y-0 z-10 ${
          isArabic
            ? "right-0 border-l border-gray-100"
            : "left-0 border-r border-gray-100"
        }`}
      >
        <div
          className={`flex items-center gap-3 mb-8 px-2 ${
            isArabic ? "flex-row-reverse" : ""
          }`}
        >
          <div className="w-10 h-10 rounded-xl border-2 border-gray-100 bg-white flex items-center justify-center shadow-md overflow-hidden">
            <Image
              src={logo}
              alt="HR FaceTime Logo"
              className="w-8 h-8 object-contain"
              priority
            />
          </div>

          <div className={isArabic ? "text-right" : ""}>
            <div className="font-bold text-[#1A1A2E] text-base leading-tight">
              HR FaceTime
            </div>
            <div className="text-xs text-gray-400">
              {dt(l, "brand.subtitle")}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 mb-6 px-2">
          <LanguageSelector buttonClassName="text-xs text-gray-500 border border-gray-200 rounded-lg px-2.5 py-1.5 hover:bg-gray-50 transition-colors" />

          <button
            onClick={toggleTheme}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-50 transition-colors"
            type="button"
          >
            {theme === "light" ? (
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6C63FF"
                strokeWidth="2"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            )}
          </button>
        </div>

        <nav className="flex-1 flex flex-col gap-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => router.push(item.href)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 w-full ${
                isArabic ? "flex-row-reverse text-right" : "text-left"
              } ${
                active === item.key
                  ? "bg-[#EEF0FF] text-[#6C63FF]"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              }`}
            >
              <NavIcon type={item.icon} />
              {dt(l, item.labelKey)}
            </button>
          ))}
        </nav>

        <div className="mt-4 border-t border-gray-100 pt-4">
          <div
            className={`flex items-center gap-3 px-2 mb-3 ${
              isArabic ? "flex-row-reverse" : ""
            }`}
          >
            <div>
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-[#EEF0FF] flex items-center justify-center text-xs font-bold text-[#6C63FF]">
                  {displayName.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>

            <div className={`min-w-0 ${isArabic ? "text-right" : ""}`}>
              <div className="text-xs font-semibold text-gray-800 truncate">
                {displayName}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            type="button"
            className="flex items-center gap-2 px-3 py-2 w-full text-sm text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>

            {dt(l, "logout")}
          </button>
        </div>
      </aside>

      <div className={`flex-1 ${isArabic ? "mr-64" : "ml-64"}`}>
        {children}
      </div>
    </div>
  );
}