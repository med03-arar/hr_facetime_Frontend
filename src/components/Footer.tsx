"use client";
import { useApp } from "@/context/AppContext";

export default function Footer() {
  const { t } = useApp();
  return (
    <footer className="bg-[#1A1A2E] text-white py-10 px-6">
      <div className="max-w-6xl mx-auto flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6C63FF] to-[#8B5CF6] flex items-center justify-center shadow">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" fill="white" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="font-bold text-base">HR FaceTime</span>
        </div>
        <p className="text-gray-400 text-sm">{t("footer.copy")}</p>
      </div>
    </footer>
  );
}
