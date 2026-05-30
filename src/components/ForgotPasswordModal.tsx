"use client";

import { useState } from "react";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  apiBase?: string;
};

export default function ForgotPasswordModal({ isOpen, onClose, apiBase }: Props) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    setError(null);
    setNote(null);
    setSuccess(false);
    if (!email) {
      setError("Veuillez renseigner une adresse email.");
      return;
    }

    setLoading(true);
    try {
      const endpoint = apiBase ? `${apiBase}/forgot-password` : 
        (process.env.NEXT_PUBLIC_AUTH_API_BASE ?? "") + "/forgot-password";

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload?.error || payload?.message || "Erreur lors de l'envoi.");
      }

      setSuccess(true);
      if (payload?.delivery_note) {
        setNote(payload.delivery_note);
      }
      if (payload?.reset_url) {
        setNote((current) => `${current ? `${current} ` : ""}Lien de test: ${payload.reset_url}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'envoi. Réessayez plus tard.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-lg">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.5">
              <path d="M12 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
              <path d="M17 11V9a5 5 0 0 0-10 0v2" />
              <rect x="3" y="11" width="18" height="10" rx="2" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-[#1A1A2E]">Mot de passe oublié ?</h3>
          <p className="text-sm text-gray-500">Entrez votre email pour recevoir un lien de réinitialisation</p>
        </div>

        <div className="mt-5">
          {error && <div className="mb-3 text-sm text-red-600">{error}</div>}
          {note && <div className="mb-3 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">{note}</div>}
          {success ? (
            <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-700">Un email de réinitialisation a été envoyé si l'adresse existe.</div>
          ) : (
            <>
              <label className="block text-sm font-medium text-gray-700 mb-2">Adresse email</label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-3 pr-3 py-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                  placeholder="votre@email.com"
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
            disabled={loading}
          >
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            className="flex-1 py-2.5 bg-[#1765F2] text-white rounded-lg text-sm font-medium hover:opacity-95 disabled:opacity-60"
            disabled={loading || success}
          >
            {loading ? "Envoi…" : "Envoyer"}
          </button>
        </div>
      </div>
    </div>
  );
}
