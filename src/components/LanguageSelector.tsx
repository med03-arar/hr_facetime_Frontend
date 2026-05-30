"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/context/AppContext";

const LANGS = [
  { code: "fr", label: "FR - Français" },
  { code: "en", label: "EN - English" },
  { code: "ar", label: "AR - العربية" },
] as const;

type LanguageCode = (typeof LANGS)[number]["code"];

interface LanguageSelectorProps {
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  showCurrentLanguage?: boolean;
}

export default function LanguageSelector({
  className = "",
  buttonClassName = "",
  menuClassName = "",
  showCurrentLanguage = true,
}: LanguageSelectorProps) {
  const { lang, setLang } = useApp();
  const [open, setOpen] = useState(false);
  const selectorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div className={`relative ${className}`.trim()} ref={selectorRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors px-2 py-1.5 rounded-lg hover:bg-gray-100 ${buttonClassName}`.trim()}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        {showCurrentLanguage ? lang.toUpperCase() : null}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className={`absolute left-1/2 top-full mt-2 min-w-[160px] -translate-x-1/2 bg-white border border-gray-100 rounded-xl shadow-lg py-1 z-50 ${menuClassName}`.trim()}>
          {LANGS.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setLang(code as LanguageCode);
                setOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 text-sm transition-colors flex items-center gap-2 ${
                lang === code ? "text-[#6C63FF] font-semibold bg-[#F0EEFF]" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {lang === code ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <span className="w-3.5" />
              )}
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}