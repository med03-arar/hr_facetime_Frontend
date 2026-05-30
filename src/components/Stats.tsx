"use client";
import { useApp } from "@/context/AppContext";

export default function Stats() {
  const { t } = useApp();
  const stats = [
    { value: "99.9%", labelKey: "stats.precision" },
    { value: "< 2s",  labelKey: "stats.time" },
    { value: "24/7",  labelKey: "stats.support" },
  ];
  return (
    <section className="py-16 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="bg-gradient-to-r from-[#5B4FE0] via-[#6C63FF] to-[#8B5CF6] rounded-3xl px-8 py-14 grid grid-cols-1 sm:grid-cols-3 gap-10 text-white text-center shadow-2xl shadow-indigo-300">
          {stats.map((s, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">{s.value}</span>
              <span className="text-indigo-200 text-sm font-medium">{t(s.labelKey)}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
