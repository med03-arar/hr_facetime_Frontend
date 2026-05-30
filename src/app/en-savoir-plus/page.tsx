"use client";

import Link from "next/link";
import { useApp } from "@/context/AppContext";
import LanguageSelector from "@/components/LanguageSelector";

const featureKeys = [
  { titleKey: "esf1.title", descKey: "esf1.desc", icon: "camera" },
  { titleKey: "esf2.title", descKey: "esf2.desc", icon: "shield" },
  { titleKey: "esf3.title", descKey: "esf3.desc", icon: "clock" },
  { titleKey: "esf4.title", descKey: "esf4.desc", icon: "chart" },
  { titleKey: "esf5.title", descKey: "esf5.desc", icon: "mobile" },
  { titleKey: "esf6.title", descKey: "esf6.desc", icon: "cloud" },
  { titleKey: "esf7.title", descKey: "esf7.desc", icon: "globe" },
  { titleKey: "esf8.title", descKey: "esf8.desc", icon: "message" },
];

const icons: Record<string, JSX.Element> = {
  camera: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" /><circle cx="12" cy="13" r="4" /></svg>,
  shield: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>,
  clock: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
  chart: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>,
  mobile: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="2" width="14" height="20" rx="2" /><line x1="12" y1="18" x2="12" y2="18" strokeWidth="2" strokeLinecap="round" /></svg>,
  cloud: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="16 17 21 12 16 7" /><path d="M21 12H9" /><path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4" /></svg>,
  globe: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>,
  message: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>,
};

const sectorKeys = ["sec1", "sec2", "sec3"];
const sectorIcons = [
  <svg key="s1" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>,
  <svg key="s2" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>,
  <svg key="s3" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>,
];

const techKeys = ["tech1", "tech2", "tech3"];
const techIcons = [
  <svg key="t1" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#6C63FF" strokeWidth="1.6"><path d="M12 2a10 10 0 0 1 10 10c0 4-2.4 7.4-5.8 9" /><path d="M12 2a10 10 0 0 0-10 10c0 4 2.4 7.4 5.8 9" /><circle cx="12" cy="12" r="3" /><path d="M12 9V5M12 19v-4M9 12H5M19 12h-4" /></svg>,
  <svg key="t2" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="1.6"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" /></svg>,
  <svg key="t3" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="1.6"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>,
];

export default function EnSavoirPlus() {
  const { t, theme, toggleTheme } = useApp();

  const stats = [
    { value: "75%",   labelKey: "es.stat1.label", subKey: "es.stat1.sub" },
    { value: "99.9%", labelKey: "es.stat2.label", subKey: "es.stat2.sub" },
    { value: "6",     labelKey: "es.stat3.label", subKey: "es.stat3.sub" },
    { value: "95%",   labelKey: "es.stat4.label", subKey: "es.stat4.sub" },
  ];

  return (
    <main className="min-h-screen bg-white font-sans">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm text-gray-500 hover:text-[#6C63FF] transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 5l-7 7 7 7" /></svg>
            {t("login.back")}
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSelector className="hidden sm:block" />
            {/* Theme toggle */}
            <button onClick={toggleTheme} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors">
              {theme === "light" ? (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#6C63FF" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
              ) : (
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
              )}
            </button>
            <Link href="/connexion" className="bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6] text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 shadow-md">
              {t("nav.login")}
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="bg-[#F0F4FF] py-20 px-6 text-center">
        <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-white border border-[#E0E7FF] text-[#6C63FF] text-sm font-medium px-4 py-2 rounded-full shadow-sm mb-8">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
            {t("es.badge")}
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#1A1A2E] leading-tight mb-5">
            {t("es.title1")}{" "}<br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6]">{t("es.title2")}</span>
          </h1>
          <p className="text-gray-500 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">{t("es.subtitle")}</p>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1A2E] mb-3">{t("es.features.title")}</h2>
            <p className="text-gray-500">{t("es.features.subtitle")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {featureKeys.map((f, i) => (
              <div key={i} className="flex gap-4 bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 group">
                <div className="w-11 h-11 shrink-0 rounded-xl bg-[#EEF0FF] flex items-center justify-center text-[#6C63FF] group-hover:bg-gradient-to-br group-hover:from-[#6C63FF] group-hover:to-[#8B5CF6] group-hover:text-white transition-all duration-200">
                  {icons[f.icon]}
                </div>
                <div>
                  <h3 className="font-bold text-[#1A1A2E] text-sm mb-1">{t(f.titleKey)}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{t(f.descKey)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="bg-gradient-to-r from-[#5B4FE0] via-[#6C63FF] to-[#8B5CF6] rounded-3xl px-8 py-14 text-white text-center shadow-2xl shadow-indigo-300">
            <h2 className="text-2xl font-bold mb-10">{t("es.stats.title")}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
              {stats.map((s, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <span className="text-3xl sm:text-4xl font-extrabold">{s.value}</span>
                  <span className="text-indigo-200 font-semibold text-sm">{t(s.labelKey)}</span>
                  <span className="text-indigo-300 text-xs leading-snug">{t(s.subKey)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sectors */}
      <section className="py-24 px-6 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1A2E] mb-3">{t("es.sectors.title")}</h2>
            <p className="text-gray-500">{t("es.sectors.subtitle")}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {sectorKeys.map((k, i) => (
              <div key={i} className="flex flex-col items-start gap-3 p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-200">
                <div className="w-12 h-12 rounded-xl bg-[#EEF0FF] flex items-center justify-center text-[#6C63FF]">{sectorIcons[i]}</div>
                <h3 className="font-bold text-[#1A1A2E] text-sm">{t(`${k}.title`)}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{t(`${k}.desc`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech */}
      <section className="py-24 px-6 bg-[#F8F9FF]">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white border border-gray-100 rounded-3xl shadow-sm px-8 py-14">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-extrabold text-[#1A1A2E] mb-3">{t("es.tech.title")}</h2>
              <p className="text-gray-500 text-sm">{t("es.tech.subtitle")}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
              {techKeys.map((k, i) => (
                <div key={i} className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#F0F4FF] flex items-center justify-center">{techIcons[i]}</div>
                  <h3 className="font-bold text-[#1A1A2E] text-sm">{t(`${k}.title`)}</h3>
                  <p className="text-gray-500 text-xs leading-relaxed">{t(`${k}.desc`)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 bg-white text-center">
        <div className="max-w-xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1A1A2E] mb-4">{t("es.cta.title")}</h2>
          <p className="text-gray-500 mb-10 text-sm leading-relaxed">{t("es.cta.subtitle")}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/connexion" className="flex items-center gap-2 bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6] text-white font-semibold px-7 py-3.5 rounded-xl shadow-lg hover:opacity-90 hover:-translate-y-0.5 transition-all duration-200 text-sm">
              {t("hero.cta")}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
            </Link>
            <Link href="/" className="flex items-center gap-2 bg-white border border-gray-200 text-[#1A1A2E] font-semibold px-7 py-3.5 rounded-xl shadow-sm hover:bg-gray-50 transition-all duration-200 text-sm">
              {t("es.cta.back")}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#1A1A2E] text-white py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col items-center gap-4 text-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6C63FF] to-[#8B5CF6] flex items-center justify-center shadow">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" fill="white" /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="white" strokeWidth="2" strokeLinecap="round" /></svg>
            </div>
            <span className="font-bold text-base">HR FaceTime</span>
          </div>
          <p className="text-gray-400 text-sm">{t("footer.copy")}</p>
        </div>
      </footer>
    </main>
  );
}
