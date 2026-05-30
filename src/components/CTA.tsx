"use client";
import Link from "next/link";
import { useApp } from "@/context/AppContext";

export default function CTA() {
  const { t } = useApp();
  return (
    <section className="py-24 px-6">
      <div className="max-w-3xl mx-auto bg-white border border-gray-100 rounded-3xl shadow-sm px-8 py-16 text-center">
        <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1A2E] mb-4 leading-tight">{t("cta.title")}</h2>
        <p className="text-gray-500 text-base leading-relaxed mb-10 max-w-lg mx-auto">{t("cta.subtitle")}</p>
        <Link href="/connexion" className="inline-flex items-center gap-2 bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6] text-white font-semibold px-8 py-4 rounded-xl shadow-lg hover:opacity-90 hover:-translate-y-0.5 transition-all duration-200 text-sm">
          {t("cta.btn")}
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </Link>
      </div>
    </section>
  );
}
