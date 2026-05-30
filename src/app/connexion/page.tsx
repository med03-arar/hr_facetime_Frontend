"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { getDashboardPathByRole } from "@/lib/roleRouting";
import LanguageSelector from "@/components/LanguageSelector";
import ForgotPasswordModal from "@/components/ForgotPasswordModal";
import logoLight from "../../../img/Logo.png";
import logoDark from "../../../img/Logosombre.png";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const AUTH_API_BASE = process.env.NEXT_PUBLIC_AUTH_API_BASE ?? `${API_ORIGIN}/api/v1/auth`;
const USERS_API_BASE = process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;
const FACE_API_BASE = process.env.NEXT_PUBLIC_FACE_API_BASE ?? `${API_ORIGIN}/api/v1/visage`;



async function fetchFullUserProfile(token: string, fallbackUser: any) {
  try {
    const apiOrigin = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
    const usersBase = process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${apiOrigin}/api/v1/users`;

    if (!fallbackUser?.id) {
      return fallbackUser;
    }

    const res = await fetch(`${usersBase}/${fallbackUser.id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      return fallbackUser;
    }

    const fullUser = await res.json();

    return {
      ...fallbackUser,
      ...fullUser,
      work_mode: fullUser.work_mode || fallbackUser.work_mode || "ONSITE",
    };
  } catch {
    return fallbackUser;
  }
}

type BasicUser = {
  email?: string;
  nom_entreprise?: string;
  nom_complet?: string;
  full_name?: string;
  name?: string;
};


function extractApiMessage(data: unknown, fallback = "Erreur"): string {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const value = obj.error || obj.message || obj.msg || obj.detail || obj.details;
    if (typeof value === "string") return value;
    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;
      const nestedValue = nested.error || nested.message || nested.msg || nested.detail || nested.details;
      if (typeof nestedValue === "string") return nestedValue;
    }
  }
  return fallback;
}

export default function Connexion() {
  const { t, theme, toggleTheme } = useApp();
  const logo = theme === "dark" ? logoDark : logoLight;
  const router = useRouter();
  const [tab, setTab] = useState<"connexion" | "inscription">("connexion");

  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  // Connexion states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Inscription states
  const [regFullName, setRegFullName] = useState("");
  const [regCompanyName, setRegCompanyName] = useState("");
  const [regCin, setRegCin] = useState("");
  const [regTel, setRegTel] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [regSuccess, setRegSuccess] = useState(false);

  const resolveCompanyName = async (userEmail: string): Promise<string> => {
    try {
      const usersRes = await fetch(`${USERS_API_BASE}/`);
      if (!usersRes.ok) return "";

      const users: BasicUser[] = await usersRes.json();
      const matchedUser = users.find(
        (u) => u.email?.toLowerCase() === userEmail.toLowerCase(),
      );

      return matchedUser?.nom_entreprise ?? "";
    } catch {
      return "";
    }
  };

  const resolveFullName = async (userEmail: string): Promise<string> => {
    try {
      const usersRes = await fetch(`${USERS_API_BASE}/`);
      if (!usersRes.ok) return "";

      const users: BasicUser[] = await usersRes.json();
      const matchedUser = users.find(
        (u) => u.email?.toLowerCase() === userEmail.toLowerCase(),
      );

      return matchedUser?.nom_complet ?? matchedUser?.full_name ?? matchedUser?.name ?? "";
    } catch {
      return "";
    }
  };


  const resolveEmployeeDestination = async (token: string, role: string) => {
    const dashboardPath = getDashboardPathByRole(role);
    if ((role || '').toUpperCase() !== 'EMPLOYEE') return dashboardPath;
    try {
      const faceRes = await fetch(`${FACE_API_BASE}/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const faceData = faceRes.ok ? await faceRes.json() : null;
      if (!faceData?.registered) return '/employee-face-setup';
    } catch {}
    return dashboardPath;
  };

  const handleLogin = async () => {
    if (!email || !password) {
      setError(t("login.error.fill_fields"));
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch(`${AUTH_API_BASE}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(
          errData?.message ||
            errData?.detail ||
            t("login.error.invalid_credentials"),
        );
      }

      const data = await response.json();
      console.log("Réponse login :", data);

      // ── Sauvegarder le token ──────────────────────────────────────────────
      if (data.access_token) {
        localStorage.setItem("access_token", data.access_token);
      }

      // ── Sauvegarder profil utilisateur (email + role + entreprise) ─────
      const resolvedEmail = data.email ?? email;
      const resolvedCompanyFromAuth =
        data.nom_entreprise ?? data.user?.nom_entreprise ?? "";
      const resolvedCompany =
        resolvedCompanyFromAuth || (await resolveCompanyName(resolvedEmail));
      const resolvedFullNameFromAuth =
        data.nom_complet ?? data.user?.nom_complet ?? data.user?.full_name ?? data.user?.name ?? "";
      const resolvedFullName =
        resolvedFullNameFromAuth || (await resolveFullName(resolvedEmail));

      const userInfo = {
        user_id: data.user?.id ?? data.id ?? null,
        employee_id: data.employee_id ?? data.user?.employee_id ?? null,
        email: resolvedEmail,
        role: data.role ?? data.user?.role ?? "EMPLOYEE",
        nom_entreprise: resolvedCompany,
        nom_complet: resolvedFullName,
      };
      localStorage.setItem("user", JSON.stringify(userInfo));
      localStorage.setItem("current_user", JSON.stringify(userInfo));

      setSuccess(true);

      // ── ✅ AJOUT : Redirection selon le rôle ─────────────────────────────
      const destination = await resolveEmployeeDestination(data.access_token, userInfo.role);

      setTimeout(() => {
        router.push(destination);
      }, 800);

    } catch (err: any) {
      setError(err.message || t("login.error.unexpected"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (
      !regFullName ||
      !regCompanyName ||
      !regCin ||
      !regEmail ||
      !regPassword ||
      !regConfirmPassword
    ) {
      setRegError(t("login.register.error.fill_fields"));
      return;
    }

    if (!/^[0-9]+$/.test(regCin.trim())) {
      setRegError("CIN invalide");
      return;
    }

    if (regTel && !/^[0-9+ ]{8,15}$/.test(regTel.trim())) {
      setRegError("Téléphone invalide");
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError(t("login.register.error.password_mismatch"));
      return;
    }

    setRegLoading(true);
    setRegError(null);
    setRegSuccess(false);

    try {
      const response = await fetch(
        `${AUTH_API_BASE}/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            nom_complet: regFullName,
            nom_entreprise: regCompanyName,
            cin: regCin.trim(),
            tel: regTel.trim() || undefined,
            email: regEmail,
            password: regPassword,
          }),
        },
      );

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(
          errData?.error || errData?.message || t("login.register.error.default"),
        );
      }

      const data = await response.json();
      console.log("Réponse register :", data);

      setRegSuccess(true);
    } catch (err: any) {
      setRegError(err.message || t("login.error.unexpected"));
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <>
    <main className="min-h-screen bg-[#F0F4FF] font-sans flex flex-col">
      {/* Top bar */}
      <div className="w-full px-8 py-5 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-[#6C63FF] transition-colors"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          {t("login.back")}
        </Link>
        <div className="flex items-center gap-3">
          <LanguageSelector buttonClassName="bg-white/70 border border-gray-200 shadow-sm hover:bg-white" />
          <button
            onClick={toggleTheme}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/60 transition-colors"
          >
            {theme === "light" ? (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#6C63FF"
                strokeWidth="2"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg
                width="17"
                height="17"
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
      </div>

      {/* Card */}
      <div className="flex-1 flex items-start justify-center px-4 py-6">
        <div className="bg-white rounded-3xl shadow-xl w-full max-w-md px-8 py-10">
          {/* Logo */}
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 rounded-xl border-2 border-gray-100 bg-white flex items-center justify-center shadow-md mb-4">
              <Image
                src={logo}
                alt="HR FaceTime Logo"
                className="w-12 h-12 object-contain"
                priority
              />
            </div>
            <h1 className="text-2xl font-extrabold text-[#1A1A2E]">
              {t("login.title")}
            </h1>
            <p className="text-gray-400 text-sm mt-1">{t("login.subtitle")}</p>
          </div>

          {/* Tabs */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-7">
            {(["connexion", "inscription"] as const).map((tabKey) => (
              <button
                key={tabKey}
                onClick={() => {
                  setTab(tabKey);
                  setError(null);
                  setRegError(null);
                  setSuccess(false);
                  setRegSuccess(false);
                }}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  tab === tabKey
                    ? "bg-white text-[#6C63FF] shadow-sm"
                    : "text-gray-400 hover:text-gray-600"
                }`}
              >
                {tabKey === "connexion"
                  ? t("login.tab.login")
                  : t("login.tab.register")}
              </button>
            ))}
          </div>

          {tab === "connexion" ? (
            <>
              {/* Success */}
              {success && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700 flex items-center gap-2">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                  {t("login.success.redirect")}
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 flex items-center gap-2">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 8v4M12 16h.01" />
                  </svg>
                  {typeof error === 'string' ? error : extractApiMessage(error)}
                </div>
              )}

              {/* Email */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                  {t("login.email")}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </span>
                  <input
                    type="email"
                    placeholder={t("login.email.placeholder")}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="mb-5">
                <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                  {t("login.password")}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    className="w-full pl-10 pr-10 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                  />
                  <button
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? (
                      <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Remember + Forgot */}
              <div className="flex items-center justify-between mb-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={() => setRemember(!remember)}
                    className="w-4 h-4 rounded border-gray-300 accent-[#6C63FF]"
                  />
                  <span className="text-sm text-gray-500">
                    {t("login.remember")}
                  </span>
                </label>
                <button onClick={() => setShowForgot(true)} className="text-sm text-[#6C63FF] font-medium hover:underline">
                  {t("login.forgot")}
                </button>
              </div>

              {/* Submit */}
              <button
                onClick={handleLogin}
                disabled={loading}
                className="w-full bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6] text-white font-bold py-3.5 rounded-xl shadow-lg hover:opacity-90 hover:-translate-y-0.5 transition-all duration-200 text-sm mb-5 disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0 disabled:hover:opacity-60"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    {t("login.loading")}
                  </span>
                ) : (
                  t("login.btn")
                )}
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3 mb-5">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-xs text-gray-400 font-medium">
                  {t("login.or")}
                </span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              {/* Social */}
              <div className="flex flex-col gap-3 mb-6">
                <button className="w-full flex items-center justify-center gap-3 border border-gray-200 rounded-xl py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all">
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  {t("login.google")}
                </button>
               
              </div>
            </>
          ) : (
            <>
              {/* Success inscription */}
              {regSuccess && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700 flex items-center gap-2">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                  {t("login.register.success")}
                </div>
              )}

              {/* Error inscription */}
              {regError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 flex items-center gap-2">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M12 8v4M12 16h.01" />
                  </svg>
                  {regError}
                </div>
              )}

              {/* Full name */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                  {t("login.fullname")}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    placeholder={t("login.fullname.placeholder")}
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                  />
                </div>
              </div>

              {/* Company name */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                  {t("login.company")}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M3 21h18" />
                      <path d="M5 21V7l7-4 7 4v14" />
                      <path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01" />
                    </svg>
                  </span>
                  <input
                    type="text"
                    placeholder={t("login.company.placeholder")}
                    value={regCompanyName}
                    onChange={(e) => setRegCompanyName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                  />
                </div>
              </div>

              {/* CIN + Téléphone */}
              <div className="mb-4 flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                    CIN
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                      <svg
                        width="17"
                        height="17"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      placeholder="Numéro CIN"
                      value={regCin}
                      onChange={(e) => setRegCin(e.target.value.replace(/\D/g, ""))}
                      className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                    />
                  </div>
                </div>

                <div className="flex-1">
                  <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                    Téléphone
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.86 19.86 0 0 1 2.09 4.18 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.72c.12 1.21.37 2.39.73 3.5a2 2 0 0 1-.45 2.11L8.91 10.91a16 16 0 0 0 6 6l1.58-1.36a2 2 0 0 1 2.11-.45c1.11.36 2.29.61 3.5.73A2 2 0 0 1 22 16.92z" />
                      </svg>
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      pattern="[0-9+ ]*"
                      placeholder="Téléphone"
                      value={regTel}
                      onChange={(e) => setRegTel(e.target.value.replace(/[^0-9+ ]/g, ""))}
                      className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Email */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                  {t("login.email")}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </span>
                  <input
                    type="email"
                    placeholder={t("login.email.placeholder")}
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                  {t("login.password")}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </span>
                  <input
                    type="password"
                    placeholder={t("login.password.placeholder")}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                  />
                </div>
              </div>

              {/* Confirm password */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-[#1A1A2E] mb-2">
                  {t("login.confirm_password")}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <rect x="3" y="11" width="18" height="11" rx="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </span>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-700 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-[#6C63FF]/30 focus:border-[#6C63FF] transition-all"
                  />
                </div>
              </div>

              {/* Submit */}
              <button
                onClick={handleRegister}
                disabled={regLoading}
                className="w-full bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6] text-white font-bold py-3.5 rounded-xl shadow-lg hover:opacity-90 hover:-translate-y-0.5 transition-all duration-200 text-sm disabled:opacity-60 disabled:cursor-not-allowed disabled:translate-y-0 disabled:hover:opacity-60"
              >
                {regLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    {t("login.register.loading")}
                  </span>
                ) : (
                  t("login.register.btn")
                )}
              </button>
            </>
          )}

          <p className="text-center text-xs text-gray-400 mt-6">
            {t("login.secure")}
          </p>
        </div>
      </div>
    </main>
    
<ForgotPasswordModal isOpen={showForgot} onClose={() => setShowForgot(false)} apiBase={AUTH_API_BASE} />

    </>
  );
}
