"use client";

import Link from "next/link";
import { useApp } from "@/context/AppContext";

export default function Hero() {
  const { t } = useApp();
  return (
    <section className="bg-[#F0F4FF] py-24 px-6 text-center">
      <div className="max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-white border border-[#E0E7FF] text-[#6C63FF] text-sm font-medium px-4 py-2 rounded-full shadow-sm mb-8">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
          {t("hero.badge")}
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-[#1A1A2E] leading-tight mb-4">
          {t("hero.title1")}{" "}
          <br className="hidden sm:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6]">
            {t("hero.title2")}
          </span>
        </h1>
        <p className="text-gray-500 text-base sm:text-lg leading-relaxed mb-10 max-w-xl mx-auto">
          {t("hero.subtitle")}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button className="flex items-center gap-2 bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6] text-white font-semibold px-7 py-3.5 rounded-xl shadow-lg hover:opacity-90 transition-all hover:shadow-xl hover:-translate-y-0.5 duration-200 text-sm">
            {t("hero.cta")}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </button>
          <Link href="/en-savoir-plus" className="flex items-center gap-2 bg-white border border-gray-200 text-[#1A1A2E] font-semibold px-7 py-3.5 rounded-xl shadow-sm hover:bg-gray-50 hover:shadow-md transition-all duration-200 text-sm">
            {t("hero.learn")}
          </Link>
        </div>
      </div>
    </section>
  );
}
