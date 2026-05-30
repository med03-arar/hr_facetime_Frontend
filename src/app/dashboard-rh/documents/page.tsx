"use client";

import { useEffect, useState } from "react";

// ─── Configuration API ───────────────────────────────────────────────────────

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
// Suppression du slash final pour éviter le double slash
const DOCUMENTS_API_BASE = `${API_ORIGIN.replace(/\/$/, "")}/api/v1/documents`;

// ─── Types ────────────────────────────────────────────────────────────────────

type DocumentStatus = "APPROVED" | "PENDING" | "REJECTED";

type DocumentType =
  | "CERTIFICAT_MEDICAL"
  | "JUSTIFICATIF_ABSENCE"
  | "CONTRAT"
  | "DIPLOME"
  | "PIECE_IDENTITE"
  | "OTHER";

// Correction 5 : utiliser user_id au lieu de employee_id
type EmployeeDocument = {
  id: string | number;
  user_id: string | number;
  employee_name: string;
  type: DocumentType;
  label?: string;
  file_name?: string;
  status: DocumentStatus;
  comment?: string;
  created_at?: string;
  reviewed_at?: string;
};

// Correction 1 : StoredDocument simplifié
type StoredDocument = {
  id?: string | number;
  user_id?: string | number;
  employee_name?: string;
  document_type?: string;
  label?: string;
  file_name?: string;
  mime_type?: string;
  status?: string;
  comment?: string;
  created_at?: string;
  reviewed_at?: string;
};

type StoredUser = {
  id?: string | number;
  email?: string;
  role?: string;
  nom_entreprise?: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalizeDocumentType(raw?: string | null): DocumentType {
  const v = (raw ?? "").trim().toUpperCase();
  if (
    v === "CERTIFICAT_MEDICAL" ||
    v === "JUSTIFICATIF_ABSENCE" ||
    v === "CONTRAT" ||
    v === "DIPLOME" ||
    v === "PIECE_IDENTITE" ||
    v === "OTHER"
  )
    return v;
  return "OTHER";
}

function normalizeDocumentStatus(raw?: string | null): DocumentStatus {
  const v = (raw ?? "").trim().toUpperCase();
  if (v === "APPROVED" || v === "PENDING" || v === "REJECTED") return v;
  return "PENDING";
}

// Correction 2 : normaliseDocument simplifiée
function normaliseDocument(
  raw: StoredDocument,
  employeeMap: Map<string, string>
): EmployeeDocument {
  return {
    id: raw.id ?? Math.random(),
    user_id: raw.user_id ?? "—",
    employee_name:
      raw.employee_name ??
      (raw.user_id != null
        ? employeeMap.get(String(raw.user_id)) ?? "—"
        : "—"),
    type: normalizeDocumentType(raw.document_type),
    label: raw.label,
    file_name: raw.file_name,
    status: normalizeDocumentStatus(raw.status),
    comment: raw.comment,
    created_at: raw.created_at,
    reviewed_at: raw.reviewed_at,
  };
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token =
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("jwt");
  if (!token) {
    throw new Error("No token found - user not logged in");
  }
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

function getCurrentCompanyName(): string {
  if (typeof window === "undefined") return "";
  try {
    const currentUser = JSON.parse(
      localStorage.getItem("current_user") ?? "null"
    ) as StoredUser | null;
    const user = JSON.parse(
      localStorage.getItem("user") ?? "null"
    ) as StoredUser | null;
    return currentUser?.nom_entreprise ?? user?.nom_entreprise ?? "";
  } catch {
    return "";
  }
}

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  CERTIFICAT_MEDICAL: "Certificat Médical",
  JUSTIFICATIF_ABSENCE: "Justificatif Absence",
  CONTRAT: "Contrat",
  DIPLOME: "Diplôme",
  PIECE_IDENTITE: "Pièce d'Identité",
  OTHER: "Autre Document",
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: DocumentStatus }) {
  const map: Record<DocumentStatus, { label: string; className: string }> = {
    APPROVED: {
      label: "Validé",
      className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    },
    PENDING: {
      label: "En Attente",
      className: "bg-amber-50 text-amber-700 border border-amber-200",
    },
    REJECTED: {
      label: "Refusé",
      className: "bg-rose-50 text-rose-700 border border-rose-200",
    },
  };

  const { label, className } = map[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

function ApproveIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function RejectIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

function ViewIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────


function extractApiMessage(data: unknown, fallback = "Erreur"): string {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const value = obj.error || obj.message || obj.msg || obj.detail || obj.details;
    if (typeof value === "string") return value;
    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;
      const nestedValue = nested.error || nested.message || nested.msg || nested.detail || nested.details;
      if (typeof nestedValue === "string") return nestedValue;
    }
  }
  return fallback;
}

export default function ValidationDocumentsPage() {
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | number | null>(null);
  const [viewLoading, setViewLoading] = useState<string | number | null>(null);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // ── Load ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setApiError(null);
      try {
        // Correction 6 : Suppression de loadEmployeeNameMap car le backend retourne déjà employee_name
        // On passe une Map vide car on n'a plus besoin d'enrichir les données
        const employeeMap = new Map<string, string>();
        
        // Correction 3 : Ajout du paramètre ?role=ADMIN dans l'URL
        const response = await fetch(`${DOCUMENTS_API_BASE}/?role=ADMIN`, {
          headers: getAuthHeaders(),
        });

        if (!response.ok) {
          throw new Error(`Erreur API: ${response.status} ${response.statusText}`);
        }

        const raw = await response.json();
        const records: StoredDocument[] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.results)
          ? raw.results
          : Array.isArray(raw?.items)
          ? raw.items
          : Array.isArray(raw?.data)
          ? raw.data
          : [];

        // Normaliser les documents (plus besoin de loadEmployeeNameMap)
        const normalizedDocs = records.map((r) => normaliseDocument(r, employeeMap));
        setDocuments(normalizedDocs);

      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur de connexion à l'API";
        setApiError(message);
        setDocuments([]);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // ── View ───────────────────────────────────────────────────────────────

  const handleView = async (id: string | number) => {
    setViewLoading(id);
    setStatus(null);

    try {
      const response = await fetch(`${DOCUMENTS_API_BASE}/${id}/view?role=ADMIN`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const errorMessage = errorData?.error || `Erreur ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      // Note: URL will be automatically cleaned up by the browser when the tab closes

    } catch (err) {
      setStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Erreur lors de l'ouverture du document",
      });
    } finally {
      setViewLoading(null);
    }
  };

  const handleDownload = async (id: string | number, fileName?: string) => {
    setActionLoading(id);
    setStatus(null);

    try {
      const response = await fetch(`${DOCUMENTS_API_BASE}/${id}/download?role=ADMIN`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const errorMessage = errorData?.error || `Erreur ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || 'document';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

    } catch (err) {
      setStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Erreur lors du téléchargement",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleDecision = async (
    id: string | number,
    decision: "APPROVED" | "REJECTED"
  ) => {
    setActionLoading(id);
    setStatus(null);

    try {
      // Correction 4 : Ajout du paramètre ?role=ADMIN dans les endpoints
      const endpoint =
        decision === "APPROVED"
          ? `${DOCUMENTS_API_BASE}/${id}/approve?role=ADMIN`
          : `${DOCUMENTS_API_BASE}/${id}/reject?role=ADMIN`;

      const response = await fetch(endpoint, {
        method: "PUT", // Utilisation de PUT comme défini dans votre API Flask
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const errorMessage = errorData?.error || `Erreur ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      // Mise à jour optimiste du state local
      setDocuments((prev) =>
        prev.map((d) => (d.id === id ? { ...d, status: decision } : d))
      );

      const documentConcerned = documents.find((d) => d.id === id);
      const employeeName = documentConcerned?.employee_name ?? "Employé inconnu";
      const actionLabel = decision === "APPROVED" ? "validé" : "refusé";
      
      setStatus({
        type: "success",
        message: `Le document de ${employeeName} a été ${actionLabel} avec succès.`,
      });

      // Auto-clear du message après 5 secondes
      setTimeout(() => setStatus(null), 5000);

    } catch (err) {
      setStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Erreur réseau lors de la modification",
      });
    } finally {
      setActionLoading(null);
    }
  };

  // ── Stats ─────────────────────────────────────────────────────────────────

  const pending = documents.filter((d) => d.status === "PENDING").length;
  const approved = documents.filter((d) => d.status === "APPROVED").length;
  const rejected = documents.filter((d) => d.status === "REJECTED").length;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <main className="flex-1 bg-[#f6f7fb] min-h-screen px-6 py-6 md:px-10">
      <div className="max-w-6xl mx-auto">

        {/* ── Header card ── */}
        <section className="mt-4 rounded-3xl overflow-hidden bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-slate-200/70">

          {/* Gradient banner */}
          <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-8 py-8 md:px-10 md:py-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 text-white">
              <div>
                <h1 className="text-3xl font-extrabold leading-tight">
                  Validation des Documents
                </h1>
                <p className="mt-2 text-white/80 text-sm">
                  Validez les documents envoyés par les employés
                </p>
              </div>

              {/* Stats pills */}
              <div className="flex flex-wrap gap-3">
                {[
                  { label: "En attente", count: pending, color: "bg-amber-400/20 text-amber-100 border-amber-300/30" },
                  { label: "Validés", count: approved, color: "bg-emerald-400/20 text-emerald-100 border-emerald-300/30" },
                  { label: "Refusés", count: rejected, color: "bg-rose-400/20 text-rose-100 border-rose-300/30" },
                ].map(({ label, count, color }) => (
                  <div
                    key={label}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold backdrop-blur-sm ${color}`}
                  >
                    <span className="text-lg font-extrabold">{count}</span>
                    <span className="font-normal opacity-90">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Body ── */}
          <div className="px-6 py-6 md:px-8 md:py-8">

            {/* Status message */}
            {status && (
              <div
                className={`mb-6 rounded-2xl border px-4 py-3 text-sm animate-fadeIn ${
                  status.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}
              >
                {status.message}
              </div>
            )}

            {/* API Error */}
            {apiError && (
              <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <strong>Erreur API :</strong> {apiError}
                <div className="mt-1 text-xs text-rose-500">
                  Vérifiez que le backend est démarré sur {API_ORIGIN}
                </div>
              </div>
            )}

            {/* Loading state */}
            {loading ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-slate-500 text-sm">
                <div className="flex items-center gap-3">
                  <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full" />
                  Chargement des documents...
                </div>
              </div>
            ) : (

              /* ── Table ── */
              <div className="overflow-x-auto rounded-2xl border border-slate-200/70">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {["Employé", "Type de Document", "Date", "Statut", "Actions"].map((col) => (
                        <th
                          key={col}
                          className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-widest text-slate-500"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {documents.map((doc, idx) => (
                      <tr
                        key={doc.id}
                        className={`border-b border-slate-100 transition-colors hover:bg-slate-50/60 ${
                          idx === documents.length - 1 ? "border-b-0" : ""
                        }`}
                      >
                        {/* Employé */}
                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {doc.employee_name}
                        </td>

                        {/* Type */}
                        <td className="px-5 py-4 text-slate-500">
                          {DOCUMENT_TYPE_LABELS[doc.type]}
                        </td>

                        {/* Date */}
                        <td className="px-5 py-4 tabular-nums text-slate-600">
                          {formatDate(doc.created_at || "")}
                        </td>

                        {/* Statut */}
                        <td className="px-5 py-4">
                          <StatusBadge status={doc.status} />
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            {/* Bouton voir */}
                            <button
                              type="button"
                              disabled={viewLoading === doc.id}
                              onClick={() => handleView(doc.id)}
                              title="Voir le document"
                              className="inline-flex items-center justify-center rounded-xl p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {viewLoading === doc.id ? (
                                <div className="animate-spin h-5 w-5 border-2 border-slate-500 border-t-transparent rounded-full" />
                              ) : (
                                <ViewIcon />
                              )}
                            </button>

                            {/* Bouton téléchargement */}
                            <button
                              type="button"
                              disabled={actionLoading === doc.id}
                              onClick={() => handleDownload(doc.id, doc.file_name)}
                              title="Télécharger le document"
                              className="inline-flex items-center justify-center rounded-xl p-1.5 text-blue-500 transition hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {actionLoading === doc.id ? (
                                <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full" />
                              ) : (
                                <DownloadIcon />
                              )}
                            </button>

                            {/* Boutons Approuver/Refuser - uniquement pour les documents en attente */}
                            {doc.status === "PENDING" && (
                              <>
                                <button
                                  type="button"
                                  disabled={actionLoading === doc.id}
                                  onClick={() => handleDecision(doc.id, "APPROVED")}
                                  title="Approuver le document"
                                  className="inline-flex items-center justify-center rounded-xl p-1.5 text-emerald-500 transition hover:bg-emerald-50 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {actionLoading === doc.id ? (
                                    <div className="animate-spin h-5 w-5 border-2 border-emerald-500 border-t-transparent rounded-full" />
                                  ) : (
                                    <ApproveIcon />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={actionLoading === doc.id}
                                  onClick={() => handleDecision(doc.id, "REJECTED")}
                                  title="Refuser le document"
                                  className="inline-flex items-center justify-center rounded-xl p-1.5 text-rose-500 transition hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {actionLoading === doc.id ? (
                                    <div className="animate-spin h-5 w-5 border-2 border-rose-500 border-t-transparent rounded-full" />
                                  ) : (
                                    <RejectIcon />
                                  )}
                                </button>
                              </>
                            )}

                            {/* Indicateur pour les documents déjà traités */}
                            {doc.status !== "PENDING" && (
                              <span className="text-xs text-slate-400 italic ml-2">
                                {doc.status === "APPROVED" ? "Validé" : "Refusé"}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {documents.length === 0 && !apiError && (
                      <tr>
                        <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                          <div className="flex flex-col items-center gap-2">
                            <svg className="h-12 w-12 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <p>Aucun document à valider pour le moment.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Animation CSS pour le fadeIn des messages */}
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </main>
  );
}