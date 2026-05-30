"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/context/AppContext";

const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";

const AUTH_API_BASE =
  process.env.NEXT_PUBLIC_AUTH_API_BASE ?? `${API_ORIGIN}/api/v1/auth`;

const COPY = {
  fr: {
    title: "Définir un nouveau mot de passe",
    subtitle:
      "Le lien reçu par email vous amène ici. Entrez votre nouveau mot de passe, puis confirmez-le.",
    password: "Nouveau mot de passe",
    confirm: "Confirmer le mot de passe",
    submit: "Mettre à jour",
    success: "Mot de passe mis à jour. Redirection...",
    mismatch: "Les mots de passe ne correspondent pas.",
    missingToken: "Lien invalide ou token manquant.",
  },
  en: {
    title: "Set a new password",
    subtitle:
      "The link sent by email brings you here. Enter a new password, then confirm it.",
    password: "New password",
    confirm: "Confirm password",
    submit: "Update password",
    success: "Password updated. Redirecting...",
    mismatch: "Passwords do not match.",
    missingToken: "Invalid link or missing token.",
  },
  ar: {
    title: "تعيين كلمة مرور جديدة",
    subtitle:
      "الرابط المرسل عبر البريد الإلكتروني يقودك إلى هنا. أدخل كلمة المرور الجديدة ثم أكدها.",
    password: "كلمة المرور الجديدة",
    confirm: "تأكيد كلمة المرور",
    submit: "تحديث كلمة المرور",
    success: "تم تحديث كلمة المرور. جارٍ التحويل...",
    mismatch: "كلمتا المرور غير متطابقتين.",
    missingToken: "الرابط غير صالح أو الرمز مفقود.",
  },
} as const;

export default function ResetPasswordClient() {
  const { lang } = useApp();
  const l = (lang as "fr" | "en" | "ar") || "fr";
  const t = COPY[l];
  const isArabic = l === "ar";

  const params = useSearchParams();
  const router = useRouter();

  const token = useMemo(() => params.get("token") || "", [params]);
  const email = useMemo(() => params.get("email") || "", [params]);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!token) {
      setMessage(t.missingToken);
      return;
    }

    if (password !== confirm) {
      setMessage(t.mismatch);
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await fetch(`${AUTH_API_BASE}/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setMessage(data.error || data.message || "Error");
        return;
      }

      setMessage(t.success);
      setTimeout(() => router.push("/connexion"), 1200);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="min-h-screen bg-[#f3f6ff] px-6 py-10"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div className="mx-auto max-w-lg rounded-[30px] border border-slate-200 bg-white p-8 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
        <h1 className="text-3xl font-extrabold text-slate-900">{t.title}</h1>

        <p className="mt-3 text-sm text-slate-500">{t.subtitle}</p>

        {email ? (
          <p className="mt-2 text-sm font-semibold text-blue-600">{email}</p>
        ) : null}

        <div className="mt-8 space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.password}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />

          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={t.confirm}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />

          <button
            type="button"
            onClick={submit}
            disabled={loading || !token}
            className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg disabled:opacity-60"
          >
            {loading ? "..." : t.submit}
          </button>

          {message ? (
            <p className="text-sm text-slate-500">{message}</p>
          ) : null}
        </div>
      </div>
    </main>
  );
}
