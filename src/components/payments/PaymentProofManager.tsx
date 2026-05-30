"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";

const API_ORIGIN =
  process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";

const DOCUMENTS_API_BASE =
  process.env.NEXT_PUBLIC_DOCUMENTS_API_BASE ??
  `${API_ORIGIN}/api/v1/documents`;

type RoleMode = "HR" | "RH" | "EMPLOYEE";

type PaymentDocument = {
  id: number;
  file_name: string;
  label?: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
  created_at?: string;
  comment?: string;
  employee_name?: string;
  mime_type?: string;
  document_type?: string;
};

const TEXT = {
  fr: {
    titleHR: "Module de preuve de paiement",
    titleEMPLOYEE: "Envoyer une preuve de paiement",
    subtitleHR:
      "Déposez vos justificatifs. L’administrateur tranche : approuvé ou refusé.",
    subtitleEMPLOYEE:
      "Chargez votre justificatif de paiement. L’administrateur le validera ou le refusera.",
    upload: "Téléverser une preuve",
    reference: "Référence / Note",
    file: "Fichier",
    submit: "Envoyer",
    uploading: "Envoi...",
    tableTitle: "Historique des preuves",
    empty: "Aucune preuve de paiement pour le moment.",
    pending: "En attente",
    approved: "Approuvé",
    rejected: "Refusé",
    view: "Voir",
    download: "Télécharger",
    refresh: "Actualiser",
    required: "Choisissez un fichier avant d’envoyer.",
    success: "Preuve envoyée avec succès.",
    failed: "Échec de l’envoi.",
    loading: "Chargement...",
  },
  en: {
    titleHR: "Payment proof module",
    titleEMPLOYEE: "Send a payment proof",
    subtitleHR: "Upload your receipts. The admin will approve or reject them.",
    subtitleEMPLOYEE: "Upload your payment proof. The admin will review it.",
    upload: "Upload proof",
    reference: "Reference / Note",
    file: "File",
    submit: "Submit",
    uploading: "Uploading...",
    tableTitle: "Proof history",
    empty: "No payment proof yet.",
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    view: "View",
    download: "Download",
    refresh: "Refresh",
    required: "Choose a file before sending.",
    success: "Proof uploaded successfully.",
    failed: "Upload failed.",
    loading: "Loading...",
  },
  ar: {
    titleHR: "وحدة إثبات الدفع",
    titleEMPLOYEE: "إرسال إثبات دفع",
    subtitleHR: "ارفع وصل الدفع. المدير سيوافق أو يرفض.",
    subtitleEMPLOYEE: "ارفع إثبات الدفع وسيتم مراجعته من طرف المدير.",
    upload: "رفع إثبات",
    reference: "مرجع / ملاحظة",
    file: "الملف",
    submit: "إرسال",
    uploading: "جارٍ الإرسال...",
    tableTitle: "سجل الإثباتات",
    empty: "لا توجد إثباتات دفع حالياً.",
    pending: "قيد المراجعة",
    approved: "مقبول",
    rejected: "مرفوض",
    view: "عرض",
    download: "تنزيل",
    refresh: "تحديث",
    required: "اختر ملفاً قبل الإرسال.",
    success: "تم إرسال الإثبات بنجاح.",
    failed: "فشل الإرسال.",
    loading: "جارٍ التحميل...",
  },
} as const;

function getAuthHeaders(): HeadersInit {
  if (typeof window === "undefined") {
    return {};
  }

  const token = localStorage.getItem("access_token");

  if (!token) {
    return {};
  }

  return {
    Authorization: `Bearer ${token}`,
  };
}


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

export default function PaymentProofManager({
  mode = "EMPLOYEE",
}: {
  mode?: RoleMode;
}) {
  const { lang } = useApp();
  const l = (lang as "fr" | "en" | "ar") || "fr";
  const t = TEXT[l];
  const isArabic = l === "ar";

  const [items, setItems] = useState<PaymentDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const sortedItems = useMemo(
    () =>
      [...items].sort((a, b) =>
        `${b.created_at ?? ""}`.localeCompare(`${a.created_at ?? ""}`),
      ),
    [items],
  );

  const loadItems = async () => {
    setLoading(true);

    try {
      const res = await fetch(`${DOCUMENTS_API_BASE}/?role=USER`, {
        headers: getAuthHeaders(),
      });

      const data: PaymentDocument[] = res.ok ? await res.json() : [];

      setItems(data.filter((doc) => doc.document_type === "PAYMENT_PROOF"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const onSubmit = async () => {
    if (!file) {
      setMessage(t.required);
      return;
    }

    const formData = new FormData();
    formData.append("document_type", "PAYMENT_PROOF");
    formData.append("label", note || "Payment proof");
    formData.append("file", file);

    setSending(true);
    setMessage(null);

    try {
      const res = await fetch(`${DOCUMENTS_API_BASE}/upload`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: formData,
      });

      if (!res.ok) {
        throw new Error();
      }

      setFile(null);
      setNote("");
      setMessage(t.success);
      await loadItems();
    } catch {
      setMessage(t.failed);
    } finally {
      setSending(false);
    }
  };

  const badgeClass = (status: string) => {
    if (status === "APPROVED") return "bg-emerald-100 text-emerald-700";
    if (status === "REJECTED") return "bg-rose-100 text-rose-700";
    return "bg-amber-100 text-amber-700";
  };

  const labelStatus = (status: string) => {
    if (status === "APPROVED") return t.approved;
    if (status === "REJECTED") return t.rejected;
    return t.pending;
  };

  return (
    <main
      className="min-h-screen bg-[#f6f8fc] px-6 py-8 md:px-10"
      dir={isArabic ? "rtl" : "ltr"}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-[28px] border border-slate-200 bg-white p-8 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">
                {(mode === "HR" || mode === "RH") ? t.titleHR : t.titleEMPLOYEE}
              </h1>

              <p className="mt-2 max-w-2xl text-sm text-slate-500">
                {(mode === "HR" || mode === "RH") ? t.subtitleHR : t.subtitleEMPLOYEE}
              </p>
            </div>

            <button
              type="button"
              onClick={loadItems}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              {t.refresh}
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="mb-4 text-lg font-bold text-slate-900">
                {t.upload}
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-600">
                    {t.reference}
                  </label>

                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-blue-500"
                    placeholder={t.reference}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-600">
                    {t.file}
                  </label>

                  <label className="flex min-h-[150px] cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed border-blue-200 bg-white px-6 py-8 text-center">
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                    />

                    <div className="mb-3 rounded-2xl bg-blue-50 p-4 text-blue-600">
                      <svg
                        className="h-8 w-8"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        <path d="M12 16V4" />
                        <path d="M8 8l4-4 4 4" />
                        <path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 16.25" />
                        <path d="M8 16h8" />
                        <path d="M8 20h8" />
                      </svg>
                    </div>

                    <p className="text-sm font-semibold text-slate-700">
                      {file ? file.name : t.upload}
                    </p>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={onSubmit}
                  disabled={sending}
                  className="rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:opacity-90 disabled:opacity-60"
                >
                  {sending ? t.uploading : t.submit}
                </button>

                {message ? (
                  <p className="text-sm text-slate-600">{typeof message === 'string' ? message : extractApiMessage(message)}</p>
                ) : null}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6">
              <h2 className="mb-4 text-lg font-bold text-slate-900">
                {t.tableTitle}
              </h2>

              <div className="space-y-3">
                {loading ? (
                  <div className="py-10 text-sm text-slate-400">
                    {t.loading}
                  </div>
                ) : null}

                {!loading && sortedItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-400">
                    {t.empty}
                  </div>
                ) : null}

                {sortedItems.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-2xl border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-800">
                          {doc.label || doc.file_name}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {doc.created_at
                            ? new Date(doc.created_at).toLocaleString()
                            : ""}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${badgeClass(
                          doc.status,
                        )}`}
                      >
                        {labelStatus(doc.status)}
                      </span>
                    </div>

                    {doc.comment ? (
                      <p className="mt-3 text-sm text-slate-500">
                        {doc.comment}
                      </p>
                    ) : null}

                    <div className="mt-4 flex gap-2">
                      <a
                        href={`${DOCUMENTS_API_BASE}/${doc.id}/view`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                      >
                        {t.view}
                      </a>

                      <a
                        href={`${DOCUMENTS_API_BASE}/${doc.id}/download`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                      >
                        {t.download}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
