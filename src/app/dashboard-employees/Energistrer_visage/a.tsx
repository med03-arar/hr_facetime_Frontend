"use client";

import { useState } from "react";

const steps = [
  { id: 1, text: "Assurez-vous d'être dans un endroit bien éclairé" },
  { id: 2, text: "Regardez directement la caméra" },
  { id: 3, text: "Centrez votre visage dans le cadre ovale" },
  { id: 4, text: "Retirez lunettes de soleil et masques" },
];

export default function ConfigurationProfil() {
  const [hovered, setHovered] = useState(false);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50 to-indigo-100 p-6">
      <div className="bg-white/80 backdrop-blur-md rounded-3xl shadow-xl shadow-blue-100/60 border border-white/60 max-w-2xl w-full px-10 py-12 flex flex-col items-center gap-8">

        {/* Camera Icon */}
        <div className="w-20 h-20 rounded-full bg-blue-100 flex items-center justify-center shadow-inner">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-9 h-9 text-blue-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.6}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z"
            />
          </svg>
        </div>

        {/* Title */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
            Configuration de votre profil
          </h1>
          <p className="text-gray-500 text-base">
            Enregistrez votre visage pour la reconnaissance faciale
          </p>
        </div>

        {/* Instructions Box */}
        <div className="w-full bg-blue-50/70 border border-blue-100 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 mb-1">
            {/* Info icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 text-blue-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span className="font-semibold text-gray-800 text-sm">
              Instructions importantes
            </span>
          </div>

          <ul className="space-y-3">
            {steps.map((step) => (
              <li key={step.id} className="flex items-center gap-3">
                <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shadow-sm">
                  {step.id}
                </span>
                <span className="text-gray-700 text-sm">{step.text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* CTA Button */}
        <button
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="flex items-center gap-2 px-8 py-3.5 rounded-xl text-white font-semibold text-base transition-all duration-300 shadow-md"
          style={{
            background: hovered
              ? "linear-gradient(135deg, #6366f1, #8b5cf6)"
              : "linear-gradient(135deg, #3b82f6, #6366f1)",
            transform: hovered ? "scale(1.03)" : "scale(1)",
            boxShadow: hovered
              ? "0 8px 24px rgba(99,102,241,0.4)"
              : "0 4px 12px rgba(99,102,241,0.25)",
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z"
            />
          </svg>
          Commencer
        </button>
      </div>
    </main>
  );
}
