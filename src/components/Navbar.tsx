"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useApp } from "@/context/AppContext";
import LanguageSelector from "@/components/LanguageSelector";
import logoLight from "../../img/Logo.png";
import logoDark from "../../img/Logosombre.png";

export default function Navbar() {
  const { theme, toggleTheme, t } = useApp();
  const logo = theme === "dark" ? logoDark : logoLight;
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl border-2 border-gray-100 bg-white flex items-center justify-center shadow-md">
            <Image src={logo} alt="HR FaceTime Logo" className="w-9 h-9 object-contain" priority />
          </div>
          <div>
            <p className="font-semibold text-[#1A1A2E] text-sm leading-tight">HR FaceTime</p>
            <p className="text-[9px] text-gray-400 leading-tight">Système RH Intelligent</p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {/* Language */}
          <LanguageSelector className="hidden sm:block" />

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="hidden sm:flex w-9 h-9 items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
          >
            {theme === "light" ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6C63FF" strokeWidth="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2">
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            )}
          </button>

          <Link href="/connexion" className="bg-gradient-to-r from-[#6C63FF] to-[#8B5CF6] text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition-opacity shadow-md">
            {t("nav.login")}
          </Link>

          <button className="sm:hidden flex flex-col gap-1.5 p-2" onClick={() => setMenuOpen(!menuOpen)}>
            <span className="w-5 h-0.5 bg-gray-600 block" />
            <span className="w-5 h-0.5 bg-gray-600 block" />
            <span className="w-5 h-0.5 bg-gray-600 block" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="sm:hidden px-6 pb-4 pt-3 flex flex-col gap-3 border-t border-gray-100">
          <p className="text-xs font-semibold text-gray-400 uppercase">Langue</p>
          <LanguageSelector
            className="w-full"
            buttonClassName="w-full justify-between bg-gray-50 border border-gray-200 hover:bg-gray-100"
            menuClassName="left-0 right-auto w-full min-w-0"
          />
          <button onClick={toggleTheme} className="flex items-center gap-2 text-sm text-gray-600 py-1">
            {theme === "light" ? "🌙 Mode sombre" : "☀️ Mode clair"}
          </button>
        </div>
      )}
    </nav>
  );
}
