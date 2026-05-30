"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/context/AppContext";

type Lang = "fr" | "en" | "ar";

// ─── Language Translations ─────────────────────────────────────────────────────

const translations: Record<Lang, Record<string, string>> = {
  fr: {
    "status.approved": "Approuvé",
    "status.pending": "En Attente",
    "status.rejected": "Refusé",
    "doctype.certificat_medical": "Certificat Médical",
    "doctype.justificatif_absence": "Justificatif d'Absence",
    "doctype.contrat": "Contrat",
    "doctype.diplome": "Diplôme",
    "doctype.piece_identite": "Pièce d'Identité",
    "doctype.other": "Autre Document",
  },
  en: {
    "status.approved": "Approved",
    "status.pending": "Pending",
    "status.rejected": "Rejected",
    "doctype.certificat_medical": "Medical Certificate",
    "doctype.justificatif_absence": "Absence Justification",
    "doctype.contrat": "Contract",
    "doctype.diplome": "Diploma",
    "doctype.piece_identite": "ID Document",
    "doctype.other": "Other Document",
  },
  ar: {
    "status.approved": "موافق عليه",
    "status.pending": "قيد الانتظار",
    "status.rejected": "مرفوض",
    "doctype.certificat_medical": "شهادة طبية",
    "doctype.justificatif_absence": "إثبات الغياب",
    "doctype.contrat": "عقد",
    "doctype.diplome": "دبلوم",
    "doctype.piece_identite": "وثيقة هوية",
    "doctype.other": "وثيقة أخرى",
  },
};

const API_ORIGIN_FALLBACK = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const DOCUMENTS_API_BASE = process.env.NEXT_PUBLIC_DOCUMENTS_API_BASE ?? `${API_ORIGIN_FALLBACK}/api/v1/documents`;

// ─── Types ────────────────────────────────────────────────────────────────────

type DocumentStatus = "APPROVED" | "PENDING" | "REJECTED";

type DocumentType =
  | "CERTIFICAT_MEDICAL"
  | "JUSTIFICATIF_ABSENCE"
  | "CONTRAT"
  | "DIPLOME"
  | "PIECE_IDENTITE"
  | "OTHER";

type Document = {
  id: string | number;
  user_id: string | number;
  document_type: DocumentType;
  file_name: string;   // original filename from backend
  label: string;       // user-defined display name
  mime_type?: string;
  taille: string;
  created_at: string;
  status: DocumentStatus;
  comment?: string;
};

// Shape returned by the backend API
type StoredDocument = {
  id?: string | number;
  user_id?: string | number;
  document_type?: string;
  file_name?: string;
  label?: string;
  mime_type?: string;
  file_data?: number;
  file_size?: number;
  size?: number;
  taille?: string | number;
  created_at?: string;
  status?: string;
  comment?: string;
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

function formatSize(bytes?: number): string {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function normaliseDocument(raw: StoredDocument): Document {
  // Try multiple possible field names for file size from backend
  const fileSize = raw.file_data ?? raw.file_size ?? raw.size ?? (typeof raw.taille === 'number' ? raw.taille : undefined);
  
  return {
    id: raw.id ?? Math.random(),
    user_id: raw.user_id ?? "—",
    document_type: normalizeDocumentType(raw.document_type),
    file_name: raw.file_name ?? "—",
    label: raw.label ?? raw.file_name ?? "—",
    mime_type: raw.mime_type,
    taille: formatSize(fileSize),
    created_at: raw.created_at ?? "",
    status: normalizeDocumentStatus(raw.status),
    comment: raw.comment,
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
    console.warn("No token found - user might not be logged in");
    return {};
  }
  return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
}

const DOCUMENT_TYPE_OPTIONS: { value: DocumentType; labelKey: string; icon: string }[] = [
  { value: "CERTIFICAT_MEDICAL",   labelKey: "doctype.certificat_medical",      icon: "🏥" },
  { value: "JUSTIFICATIF_ABSENCE", labelKey: "doctype.justificatif_absence",  icon: "📋" },
  { value: "CONTRAT",              labelKey: "doctype.contrat",                 icon: "📝" },
  { value: "DIPLOME",              labelKey: "doctype.diplome",                 icon: "🎓" },
  { value: "PIECE_IDENTITE",       labelKey: "doctype.piece_identite",        icon: "🪪" },
  { value: "OTHER",                labelKey: "doctype.other",          icon: "📄" },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status, t }: { status: DocumentStatus; t: (key: string) => string }) {
  const map: Record<DocumentStatus, { labelKey: string; className: string }> = {
    APPROVED: {
      labelKey: "status.approved",
      className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    },
    PENDING: {
      labelKey: "status.pending",
      className: "bg-amber-50 text-amber-700 border border-amber-200",
    },
    REJECTED: {
      labelKey: "status.rejected",
      className: "bg-rose-50 text-rose-700 border border-rose-200",
    },
  };
  const { labelKey, className } = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {t(labelKey)}
    </span>
  );
}

function UploadIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

// ─── Upload Modal ─────────────────────────────────────────────────────────────

type UploadModalProps = {
  file: File;
  onConfirm: (name: string, type: DocumentType) => void;
  onCancel: () => void;
  uploading: boolean;
  t: (key: string) => string;
};

function UploadModal({ file, onConfirm, onCancel, uploading, t }: UploadModalProps) {
  const [name, setName] = useState(file.name.replace(/\.[^/.]+$/, ""));
  const [type, setType] = useState<DocumentType>("OTHER");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(name.trim() || file.name, type);
  };

  return (
    /* Backdrop */
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Panel */}
      <div className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl border border-slate-200/60 overflow-hidden">

        {/* Top gradient strip */}
        <div className="h-1.5 bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff]" />

        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Informations du Document</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Personnalisez le nom et le type avant l'enregistrement
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="ml-4 flex-shrink-0 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          >
            <XIcon />
          </button>
        </div>

        {/* File preview pill */}
        <div className="mx-6 mb-5 flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-500">
            <FileIcon />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-700" title={file.name}>
              {file.name}
            </p>
            <p className="text-xs text-slate-400">{formatSize(file.size)}</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-5">

          {/* Nom du document */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-slate-500">
              Nom du document
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex : Certificat médical janvier 2026"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 shadow-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Type de document */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-widest text-slate-500">
              Type de document
            </label>
            <div className="grid grid-cols-2 gap-2">
              {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-all ${
                    type === opt.value
                      ? "border-blue-400 bg-blue-50 text-blue-700 shadow-sm ring-2 ring-blue-100"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span className="text-base leading-none">{opt.icon}</span>
                  <span className="leading-tight">{t(opt.labelKey)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={uploading}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <UploadIcon className="h-4 w-4" />
              {uploading ? "Upload en cours..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MesDocumentsPage() {
  const { lang } = useApp();
  const l = (lang as Lang) ?? "fr";
  const t = (key: string) => translations[l][key] ?? key;
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [viewLoading, setViewLoading] = useState<string | number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Load ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${DOCUMENTS_API_BASE}/`, {
          headers: getAuthHeaders(),
        });
        if (!response.ok) throw new Error("API unavailable");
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
        setDocuments(records.map(normaliseDocument));
      }finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // ── View document ──────────────────────────────────────────────────────

  const handleView = async (id: string | number) => {
  setViewLoading(id);
  setUploadStatus(null);

  let newTab: Window | null = null;
  try {
    // Ouvre un nouvel onglet immédiatement pour éviter les bloqueurs
    // et améliorer la sensation de réactivité.
    newTab = window.open("", "_blank");
    if (newTab) {
      try {
        newTab.document.title = "Chargement...";
      } catch (e) {
        // Some browsers restrict direct access to the new window's document
      }
    }

    const viewUrl = `${DOCUMENTS_API_BASE}/${id}/view`;
    console.debug("[MesDocuments] fetching view URL:", viewUrl);
    const response = await fetch(viewUrl, {
      headers: {
        ...getAuthHeaders(),
      },
    });

    console.debug("[MesDocuments] view response status:", response.status, response.statusText);

    // If the API returned 401, clear local auth and redirect to login.
    if (response.status === 401) {
      if (newTab && !newTab.closed) newTab.close();
      try {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        localStorage.removeItem("current_user");
      } catch (e) {
        // ignore
      }
      window.location.href = "/connexion";
      return;
    }
    try {
      console.debug("[MesDocuments] view content-type:", response.headers.get("content-type"));
    } catch (e) {
      /* ignore */
    }

    if (!response.ok) {
      const errorData = await response.text().catch(() => null);
      console.error("[MesDocuments] view error body:", errorData);
      throw new Error(errorData || `Erreur ${response.status}: ${response.statusText}`);
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);

    if (newTab) {
      newTab.location.href = url;
    } else {
      window.open(url, "_blank");
    }

    // Revoke the object URL after a delay to give the browser time to load it
    setTimeout(() => URL.revokeObjectURL(url), 60_000);

  } catch (err) {
    if (newTab && !newTab.closed) newTab.close();
    setUploadStatus({
      type: "error",
      message: err instanceof Error ? err.message : "Erreur lors de l'ouverture du document",
    });
  } finally {
    setViewLoading(null);
  }
};
  // ── File validation (no upload yet – opens modal) ─────────────────────────

  const validateAndOpen = (file: File) => {
    const maxSize = 5 * 1024 * 1024;
    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/png",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (!allowed.includes(file.type)) {
      setUploadStatus({
        type: "error",
        message: "Format non supporté. Utilisez PDF, JPG, PNG, DOC ou DOCX.",
      });
      return;
    }
    if (file.size > maxSize) {
      setUploadStatus({
        type: "error",
        message: "Le fichier dépasse la limite de 5 MB.",
      });
      return;
    }

    setUploadStatus(null);
    setPendingFile(file);
  };

  // ── Confirmed upload (called from modal) ──────────────────────────────────

  const handleConfirmUpload = async (label: string, document_type: DocumentType) => {
    if (!pendingFile) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", pendingFile);          // backend reads file_name & file_data from this
      formData.append("document_type", document_type);
      formData.append("label", label);

      const authHeaders = getAuthHeaders();
      if (authHeaders["Content-Type"]) delete authHeaders["Content-Type"];

      const uploadUrl = `${DOCUMENTS_API_BASE}/upload`;
      console.debug("[MesDocuments] uploading to:", uploadUrl, "with headers:", authHeaders);
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: authHeaders,
        body: formData,
      });

      console.debug("[MesDocuments] upload response:", response.status, response.statusText);
      if (!response.ok) {
        const errorData = await response.text().catch(() => null);
        console.error("[MesDocuments] upload error body:", errorData);
        throw new Error(errorData || `Erreur ${response.status}: ${response.statusText}`);
      }

      // Try to parse success response body for info
      const successText = await response.text().catch(() => null);
      console.debug("[MesDocuments] upload success body:", successText);

      const newDoc: Document = {
        id: Date.now(),
        user_id: 1,
        document_type,
        file_name: pendingFile.name,
        label,
        mime_type: pendingFile.type,
        taille: formatSize(pendingFile.size),
        created_at: new Date().toISOString(),
        status: "PENDING",
      };

      setDocuments((prev) => [newDoc, ...prev]);
      setUploadStatus({
        type: "success",
        message: `"${label}" a été uploadé avec succès.`,
      });
    } catch {
      setUploadStatus({
        type: "error",
        message: "Erreur lors de l'upload. Veuillez réessayer.",
      });
    } finally {
      setUploading(false);
      setPendingFile(null);
    }
  };

  const handleCancelUpload = () => {
    setPendingFile(null);
    setUploading(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndOpen(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndOpen(file);
  };

  // ── Stats ─────────────────────────────────────────────────────────────────

  const approved = documents.filter((d) => d.status === "APPROVED").length;
  const pending  = documents.filter((d) => d.status === "PENDING").length;
  const rejected = documents.filter((d) => d.status === "REJECTED").length;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Upload modal (shown after file selection, before API call) ── */}
      {pendingFile && (
        <UploadModal
          file={pendingFile}
          onConfirm={handleConfirmUpload}
          onCancel={handleCancelUpload}
          uploading={uploading}
          t={t}
        />
      )}

      <main className="flex-1 bg-[#f6f7fb] min-h-screen px-6 py-6 md:px-10">
        <div className="max-w-6xl mx-auto">

          {/* ── Header card ── */}
          <section className="mt-4 rounded-3xl overflow-hidden bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-slate-200/70">

            {/* Gradient banner */}
            <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-8 py-8 md:px-10 md:py-10">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 text-white">
                <div>
                  <h1 className="text-3xl font-extrabold leading-tight">Mes Documents</h1>
                  <p className="mt-2 text-white/80 text-sm">
                    Téléchargez et gérez vos documents et justificatifs
                  </p>
                </div>

                {/* Stats pills */}
                <div className="flex flex-wrap gap-3">
                  {[
                    { label: "Approuvés",  count: approved, color: "bg-emerald-400/20 text-emerald-100 border-emerald-300/30" },
                    { label: "En Attente", count: pending,  color: "bg-amber-400/20 text-amber-100 border-amber-300/30" },
                    { label: "Refusés",    count: rejected, color: "bg-rose-400/20 text-rose-100 border-rose-300/30" },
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

              {/* Upload status message */}
              {uploadStatus && (
                <div
                  className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
                    uploadStatus.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-rose-200 bg-rose-50 text-rose-700"
                  }`}
                >
                  {uploadStatus.message}
                </div>
              )}

              {/* ── Drop zone ── */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`mb-8 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
                  dragOver ? "border-blue-400 bg-blue-50" : "border-blue-200 bg-blue-50/40"
                }`}
              >
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-500">
                  <UploadIcon className="h-6 w-6" />
                </div>
                <p className="mb-1 text-base font-bold text-slate-800">
                  Télécharger un Document
                </p>
                <p className="mb-5 text-sm text-slate-500">
                  Certificat médical, justificatif d'absence ou autre document
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <UploadIcon className="h-4 w-4" />
                  {uploading ? "Upload en cours..." : "Choisir un Fichier"}
                </button>

                <p className="mt-4 text-xs text-slate-400">
                  Formats acceptés : PDF, JPG, PNG, DOC, DOCX (Max 5 MB)
                </p>
              </div>

              {/* Loading state */}
              {loading ? (
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-slate-500 text-sm">
                  Chargement de vos documents...
                </div>
              ) : (

                /* ── Table ── */
                <div className="overflow-x-auto rounded-2xl border border-slate-200/70">
                  <div className="px-6 py-4 border-b border-slate-200 bg-white">
                    <h2 className="text-base font-bold text-slate-800">
                      Mes Documents ({documents.length})
                    </h2>
                  </div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        {["Document", "Type", "Taille", "Date", "Statut", "Actions"].map((col) => (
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
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-500">
                                <FileIcon />
                              </div>
                              <div className="min-w-0">
                                <p className="max-w-[180px] truncate font-semibold text-slate-800" title={doc.label}>
                                  {doc.label}
                                </p>
                                <p className="max-w-[180px] truncate text-xs text-slate-400" title={doc.file_name}>
                                  {doc.file_name}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-slate-500">
                            {t(`doctype.${doc.document_type.toLowerCase()}`)}
                          </td>
                          <td className="px-5 py-4 tabular-nums text-slate-600 font-medium">{doc.taille || "—"}</td>
                          <td className="px-5 py-4 tabular-nums text-slate-600">{formatDate(doc.created_at)}</td>
                          <td className="px-5 py-4">
                            <StatusBadge status={doc.status} t={t} />
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={viewLoading === doc.id}
                                onClick={() => handleView(doc.id)}
                                title="Voir le document"
                                aria-busy={viewLoading === doc.id}
                                className="inline-flex items-center justify-center rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 hover:scale-105 transition-transform duration-150 ease-out active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {viewLoading === doc.id ? (
                                  <div className="animate-spin h-5 w-5 border-2 border-slate-500 border-t-transparent rounded-full transition-opacity duration-200" />
                                ) : (
                                  <EyeIcon />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      {documents.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                            Aucun document trouvé. Commencez par en uploader un.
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
      </main>
    </>
  );
}
