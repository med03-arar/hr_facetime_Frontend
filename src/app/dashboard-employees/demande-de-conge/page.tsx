"use client";

import SubscriptionLock from "@/components/subscription/SubscriptionLock";
import { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { authHeaders, resolveCurrentEmployee } from "@/lib/sessionUser";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const LEAVES_API_BASE =
  process.env.NEXT_PUBLIC_LEAVES_API_BASE ?? `${API_ORIGIN}/api/v1/leaves`;

type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";
type LeaveType = "ANNUAL" | "SICK" | "UNPAID" | "MATERNITY" | "OTHER";

type Conge = {
  id: string | number;
  employee_id: string | number;
  type: LeaveType;
  start_date: string;
  end_date: string;
  days: number;
  status: LeaveStatus;
  requested_at: string;
  reason: string;
};

type StoredConge = {
  id?: string | number;
  employee_id?: string | number;
  type?: string;
  leave_type?: string;
  start_date?: string;
  date_debut?: string;
  end_date?: string;
  date_fin?: string;
  days?: number;
  jours?: number;
  status?: string;
  statut?: string;
  requested_at?: string;
  date_demande?: string;
  created_at?: string;
  reason?: string;
  motif?: string;
};

type CongeForm = {
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  reason: string;
};

const COPY = {
  fr: {
    title: "Demande de Congé",
    subtitle: "Soumettez une nouvelle demande de congé",
    newRequest: "Nouvelle Demande",
    myRequests: "Mes Demandes",
    type: "Type de Congé",
    start: "Date de Début",
    end: "Date de Fin",
    reason: "Motif (optionnel)",
    placeholder: "Décrivez brièvement le motif...",
    submit: "Soumettre",
    submitting: "Envoi en cours...",
    loading: "Chargement de vos demandes...",
    empty: "Aucune demande de congé pour le moment.",
    requiredDates: "Veuillez renseigner les dates de début et de fin.",
    invalidDates: "La date de fin doit être postérieure à la date de début.",
    userNotFound: "Utilisateur introuvable. Reconnectez-vous avant d’envoyer une demande.",
    success: "Votre demande de congé a été enregistrée dans la base.",
    requested: "Demandé le",
    days: "jour",
  },
  en: {
    title: "Leave Request",
    subtitle: "Submit a new leave request",
    newRequest: "New Request",
    myRequests: "My Requests",
    type: "Leave Type",
    start: "Start Date",
    end: "End Date",
    reason: "Reason (optional)",
    placeholder: "Briefly describe the reason...",
    submit: "Submit",
    submitting: "Submitting...",
    loading: "Loading your requests...",
    empty: "No leave requests yet.",
    requiredDates: "Please fill start and end dates.",
    invalidDates: "End date must be after start date.",
    userNotFound: "User not found. Please reconnect before sending a request.",
    success: "Your leave request has been saved.",
    requested: "Requested on",
    days: "day",
  },
  ar: {
    title: "طلب إجازة",
    subtitle: "أرسل طلب إجازة جديد",
    newRequest: "طلب جديد",
    myRequests: "طلباتي",
    type: "نوع الإجازة",
    start: "تاريخ البداية",
    end: "تاريخ النهاية",
    reason: "السبب (اختياري)",
    placeholder: "اكتب السبب باختصار...",
    submit: "إرسال",
    submitting: "جارٍ الإرسال...",
    loading: "جارٍ تحميل الطلبات...",
    empty: "لا توجد طلبات إجازة حالياً.",
    requiredDates: "يرجى إدخال تاريخ البداية والنهاية.",
    invalidDates: "تاريخ النهاية يجب أن يكون بعد تاريخ البداية.",
    userNotFound: "المستخدم غير موجود. أعد تسجيل الدخول قبل إرسال الطلب.",
    success: "تم حفظ طلب الإجازة.",
    requested: "تم الطلب في",
    days: "يوم",
  },
} as const;

const LEAVE_TYPES: Array<{ value: LeaveType; label: Record<"fr" | "en" | "ar", string> }> = [
  { value: "ANNUAL", label: { fr: "Congé Annuel", en: "Annual Leave", ar: "إجازة سنوية" } },
  { value: "SICK", label: { fr: "Congé Maladie", en: "Sick Leave", ar: "إجازة مرضية" } },
  { value: "UNPAID", label: { fr: "Congé Sans Solde", en: "Unpaid Leave", ar: "إجازة بدون أجر" } },
  { value: "MATERNITY", label: { fr: "Congé Maternité", en: "Maternity Leave", ar: "إجازة أمومة" } },
  { value: "OTHER", label: { fr: "Autre", en: "Other", ar: "أخرى" } },
];

function normalizeLeaveType(raw?: string | null): LeaveType {
  const value = (raw ?? "").trim().toUpperCase();
  if (value === "ANNUAL" || value === "SICK" || value === "UNPAID" || value === "MATERNITY" || value === "OTHER") return value;
  return "OTHER";
}

function normalizeStatus(raw?: string | null): LeaveStatus {
  const value = (raw ?? "").trim().toUpperCase();
  if (value === "APPROVED" || value === "REJECTED" || value === "PENDING") return value;
  return "PENDING";
}

function diffDays(start: string, end: string): number {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
  return Math.round((e - s) / 86400000) + 1;
}

function normalise(raw: StoredConge): Conge {
  const startDate = raw.start_date ?? raw.date_debut ?? "";
  const endDate = raw.end_date ?? raw.date_fin ?? "";

  return {
    id: raw.id ?? Math.random(),
    employee_id: raw.employee_id ?? "—",
    type: normalizeLeaveType(raw.type ?? raw.leave_type),
    start_date: startDate,
    end_date: endDate,
    days: raw.days ?? raw.jours ?? diffDays(startDate, endDate),
    status: normalizeStatus(raw.status ?? raw.statut),
    requested_at: raw.requested_at ?? raw.date_demande ?? raw.created_at ?? "",
    reason: raw.reason ?? raw.motif ?? "",
  };
}

function formatDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR");
}

function CalendarIcon() {
  return (
    <svg className="h-5 w-5 text-[#1565ff]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <path d="M8 2v4M16 2v4M3 10h18" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg className="h-5 w-5 text-[#1565ff]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 3" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7Z" />
    </svg>
  );
}

function StatusBadge({ status, lang }: { status: LeaveStatus; lang: "fr" | "en" | "ar" }) {
  const labels = {
    PENDING: { fr: "En Attente", en: "Pending", ar: "قيد الانتظار" },
    APPROVED: { fr: "Approuvée", en: "Approved", ar: "مقبولة" },
    REJECTED: { fr: "Refusée", en: "Rejected", ar: "مرفوضة" },
  };

  const map = {
    PENDING: "bg-amber-50 text-amber-700 border border-amber-200",
    APPROVED: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    REJECTED: "bg-rose-50 text-rose-700 border border-rose-200",
  } as const;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${map[status]}`}>
      {labels[status][lang]}
    </span>
  );
}

export default function DemandeConge() {
  const { lang } = useApp();
  const l = (lang === "ar" || lang === "en" || lang === "fr" ? lang : "fr") as "fr" | "en" | "ar";
  const t = COPY[l];
  const isArabic = l === "ar";

  const [demandes, setDemandes] = useState<Conge[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [form, setForm] = useState<CongeForm>({
    leave_type: "ANNUAL",
    start_date: "",
    end_date: "",
    reason: "",
  });

  const days = diffDays(form.start_date, form.end_date);

  const load = async () => {
    setLoading(true);

    const user = await resolveCurrentEmployee();

    if (!user?.id) {
      setDemandes([]);
      setLoading(false);
      return;
    }

    const res = await fetch(`${LEAVES_API_BASE}/?employee_id=${user.id}`, {
      headers: authHeaders(),
    });

    const raw = res.ok ? await res.json() : [];
    const records: StoredConge[] = Array.isArray(raw) ? raw : [];
    setDemandes(records.map(normalise));

    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.start_date || !form.end_date) {
      setStatus({ type: "error", message: t.requiredDates });
      return;
    }

    if (days <= 0) {
      setStatus({ type: "error", message: t.invalidDates });
      return;
    }

    setSubmitting(true);
    setStatus(null);

    const user = await resolveCurrentEmployee();

    if (!user?.id) {
      setStatus({ type: "error", message: t.userNotFound });
      setSubmitting(false);
      return;
    }

    const payload = {
      employee_id: user.id,
      leave_type: form.leave_type,
      type: form.leave_type,
      start_date: form.start_date,
      end_date: form.end_date,
      days,
      reason: form.reason,
      requested_at: new Date().toISOString().slice(0, 10),
    };

    const response = await fetch(`${LEAVES_API_BASE}/`, {
      method: "POST",
      headers: {
        ...Object.fromEntries(new Headers(authHeaders()).entries()),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const responseData = await response.json().catch(() => ({}));

    if (!response.ok) {
      setStatus({ type: "error", message: responseData.error || responseData.message || "Erreur" });
      setSubmitting(false);
      return;
    }

    const savedLeave = normalise(responseData.leave ?? payload);
    setDemandes((prev) => [savedLeave, ...prev]);
    setForm({ leave_type: "ANNUAL", start_date: "", end_date: "", reason: "" });
    setStatus({ type: "success", message: t.success });
    setSubmitting(false);
  };

  return (
    <SubscriptionLock>
    <main className="min-h-screen flex-1 bg-[#f6f7fb] px-6 py-6 md:px-10" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-6xl">
        <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)]">
          <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-8 py-8 md:px-10 md:py-10">
            <div className="text-white">
              <h1 className="text-3xl font-extrabold leading-tight">{t.title}</h1>
              <p className="mt-2 text-sm text-white/80">{t.subtitle}</p>
            </div>
          </div>

          <div className="px-6 py-6 md:px-8 md:py-8">
            {status && (
              <div className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${
                status.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}>
                {status.message}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-center gap-2">
                  <CalendarIcon />
                  <h2 className="text-base font-extrabold text-slate-800">{t.newRequest}</h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <label className="block">
                    <span className="mb-1 block text-sm font-semibold text-slate-700">{t.type}</span>
                    <select
                      value={form.leave_type}
                      onChange={(e) => setForm((f) => ({ ...f, leave_type: e.target.value as LeaveType }))}
                      className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                    >
                      {LEAVE_TYPES.map((item) => (
                        <option key={item.value} value={item.value}>{item.label[l]}</option>
                      ))}
                    </select>
                  </label>

                  <div className="grid grid-cols-2 gap-4">
                    <label className="block">
                      <span className="mb-1 block text-sm font-semibold text-slate-700">{t.start}</span>
                      <input
                        type="date"
                        value={form.start_date}
                        onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                      />
                    </label>

                    <label className="block">
                      <span className="mb-1 block text-sm font-semibold text-slate-700">{t.end}</span>
                      <input
                        type="date"
                        value={form.end_date}
                        onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}
                        className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                      />
                    </label>
                  </div>

                  {days > 0 && (
                    <div className="rounded-xl border border-[#1565ff]/15 bg-[#1565ff]/5 px-4 py-2.5 text-sm font-semibold text-[#1565ff]">
                      {days} {t.days}{days > 1 && l !== "ar" ? "s" : ""}
                    </div>
                  )}

                  <label className="block">
                    <span className="mb-1 block text-sm font-semibold text-slate-700">{t.reason}</span>
                    <textarea
                      rows={4}
                      value={form.reason}
                      placeholder={t.placeholder}
                      onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                      className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1565ff] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#1565ff]/25 transition hover:bg-[#0f4fd2] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    <SendIcon />
                    {submitting ? t.submitting : t.submit}
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-center gap-2">
                  <ClockIcon />
                  <h2 className="text-base font-extrabold text-slate-800">{t.myRequests}</h2>
                </div>

                {loading ? (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6 text-sm text-slate-500">
                    {t.loading}
                  </div>
                ) : demandes.length === 0 ? (
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6 text-center text-sm text-slate-400">
                    {t.empty}
                  </div>
                ) : (
                  <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
                    {demandes.map((d) => {
                      const label = LEAVE_TYPES.find((item) => item.value === d.type)?.label[l] ?? d.type;

                      return (
                        <div key={d.id} className="rounded-2xl border border-slate-200/70 bg-slate-50/60 px-5 py-4 transition hover:bg-slate-100/60">
                          <div className="flex items-start justify-between gap-3">
                            <span className="text-sm font-extrabold text-slate-800">{label}</span>
                            <StatusBadge status={d.status} lang={l} />
                          </div>

                          <p className="mt-1.5 text-xs text-slate-500">
                            {formatDate(d.start_date)} – {formatDate(d.end_date)}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-600">
                              {d.days} {t.days}{d.days > 1 && l !== "ar" ? "s" : ""}
                            </span>

                            {d.reason ? (
                              <span className="max-w-[60%] truncate text-right text-xs text-slate-500">
                                {d.reason}
                              </span>
                            ) : null}

                            {d.requested_at ? (
                              <span className="text-xs text-slate-400">
                                {t.requested} {formatDate(d.requested_at)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
    </SubscriptionLock>
  );
}