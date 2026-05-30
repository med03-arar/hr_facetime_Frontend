"use client";

import { useEffect, useState } from "react";
import { fetchMySubscription, type SubscriptionState } from "@/lib/subscription";
import { useApp } from "@/context/AppContext";

const COPY = {
  fr: {
    title: "Abonnement requis",
    rh: "Votre abonnement HR FaceTime a expiré. Veuillez envoyer une preuve de paiement pour réactiver l’accès complet.",
    employee: "Le service de votre entreprise est temporairement suspendu. Veuillez contacter votre responsable RH.",
    pay: "Envoyer une preuve de paiement",
  },
  en: {
    title: "Subscription required",
    rh: "Your HR FaceTime subscription has expired. Please upload payment proof to reactivate full access.",
    employee: "Your company service is temporarily suspended. Please contact your HR manager.",
    pay: "Upload payment proof",
  },
  ar: {
    title: "الاشتراك مطلوب",
    rh: "انتهى اشتراك HR FaceTime. يرجى إرسال إثبات الدفع لإعادة تفعيل الوصول الكامل.",
    employee: "خدمة شركتك متوقفة مؤقتاً. يرجى التواصل مع مسؤول الموارد البشرية.",
    pay: "إرسال إثبات الدفع",
  },
} as const;

function getRole() {
  if (typeof window === "undefined") return "EMPLOYEE";
  try {
    const raw = localStorage.getItem("current_user") || localStorage.getItem("user");
    if (!raw) return "EMPLOYEE";
    return JSON.parse(raw).role || "EMPLOYEE";
  } catch {
    return "EMPLOYEE";
  }
}

export default function SubscriptionLock({ children }: { children: React.ReactNode }) {
  const { lang } = useApp();
  const l = (lang === "ar" || lang === "en" || lang === "fr" ? lang : "fr") as "fr" | "en" | "ar";
  const t = COPY[l];

  const [state, setState] = useState<SubscriptionState | null>(null);
  const [loading, setLoading] = useState(true);
  const role = getRole();

  useEffect(() => {
    fetchMySubscription()
      .then(setState)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !state || state.allowed) return <>{children}</>;

  return (
    <main className="min-h-screen bg-[#f6f8fc] px-6 py-10">
      <div className="mx-auto max-w-3xl rounded-[32px] border border-amber-200 bg-white p-8 shadow-[0_18px_70px_rgba(15,23,42,0.10)]">
        <div className="mb-4 inline-flex rounded-full bg-amber-100 px-4 py-2 text-sm font-black text-amber-700">
          {state.subscription_status || "SUSPENDED"}
        </div>

        <h1 className="text-3xl font-black text-slate-950">{t.title}</h1>

        <p className="mt-4 text-base leading-7 text-slate-600">
          {role === "RH" ? t.rh : t.employee}
        </p>

        <div className="mt-6 rounded-2xl bg-slate-50 p-5 text-sm text-slate-600">
          <p><b>Company:</b> {state.company || "—"}</p>
          <p><b>Payment:</b> {state.payment_status || "—"}</p>
          <p><b>Subscription:</b> {state.subscription_status || "—"}</p>
          <p><b>Expires:</b> {state.subscription_expires_at || "—"}</p>
        </div>

        {null}
      </div>
    </main>
  );
}
