"use client";

import React, { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { authHeaders, resolveCurrentEmployee } from "@/lib/sessionUser";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";

const SALAIRES_API_BASE =
  process.env.NEXT_PUBLIC_SALAIRES_API_BASE ?? `${API_ORIGIN}/api/v1/salaires`;

const PRIMES_API_BASE =
  process.env.NEXT_PUBLIC_PRIMES_API_BASE ?? `${API_ORIGIN}/api/v1/primes`;

const DEDUCTIONS_API_BASE =
  process.env.NEXT_PUBLIC_DEDUCTIONS_API_BASE ?? `${API_ORIGIN}/api/v1/deductions`;

type SalaireStatus = "PAID" | "PENDING" | "CANCELLED" | "paid" | "pending" | "cancelled" | string;
type CurrencyCode = "TND" | "EUR" | "USD";
type Lang = "fr" | "en" | "ar";

type Salaire = {
  id: string | number;
  employee_id: string | number;
  periode: string;
  brut: number;
  net: number;
  date_paiement: string;
  status: SalaireStatus;
  devise?: CurrencyCode;
  primes?: number;
  deductions?: number;
  fiche_url?: string;
};

type StoredSalaire = {
  id?: string | number;
  employee_id?: string | number;
  periode?: string;
  mois?: string;
  brut?: number;
  salaire_brut?: number;
  salaire_base?: number;
  net?: number;
  salaire_net?: number;
  devise?: string;
  primes?: number;
  bonuses?: number;
  deductions?: number;
  date_paiement?: string;
  paid_at?: string;
  date?: string;
  created_at?: string;
  status?: string;
  statut?: string;
  fiche_url?: string;
  bulletin_url?: string;
};

const pageTranslations: Record<Lang, Record<string, string>> = {
  fr: {
    "salary.title": "Mon Salaire",
    "salary.subtitle": "Consultez le statut de votre salaire et l'historique des paiements",
    "salary.paid": "Payés",
    "salary.pending": "En Attente",
    "salary.salary": "Salaire",
    "salary.net": "Salaire net:",
    "salary.gross": "Salaire brut:",
    "salary.deposited": "Déposé le",
    "salary.primes": "Primes",
    "salary.deductions": "Déductions",
    "salary.history": "Historique des Paiements",
    "salary.column.period": "Période",
    "salary.column.brut": "Brut",
    "salary.column.net": "Net",
    "salary.column.date": "Date",
    "salary.column.status": "Statut",
    "salary.column.actions": "Actions",
    "salary.loading": "Chargement de l'historique des paiements...",
    "salary.no_payment": "Aucun paiement trouvé.",
    "salary.no_salary": "Aucun salaire disponible.",
    "salary.prime_details": "Détails des Primes",
    "salary.prime_total": "Prime totale du mois",
    "salary.prime_list": "Liste des primes",
    "salary.prime_loading": "Chargement des primes…",
    "salary.prime_not_found": "Aucune prime trouvée pour le moment.",
    "salary.deduction_details": "Détails des Déductions",
    "salary.deduction_total": "Déductions totales du mois",
    "salary.deduction_list": "Liste des déductions",
    "salary.deduction_loading": "Chargement des déductions…",
    "salary.deduction_not_found": "Aucune déduction trouvée pour le moment.",
    "salary.total": "Total",
    "salary.close": "Fermer",
    "prime.open": "Cliquer pour consulter prime",
    "deduction.open": "Cliquer pour consulter Déductions",
    "salary.download": "Télécharger le bulletin",
    "salary.no_bulletin": "Aucun bulletin disponible",
    "common.type": "Type",
    "status.paid": "Payé",
    "status.pending": "En Attente",
    "status.cancelled": "Annulé",
  },
  en: {
    "salary.title": "My Salary",
    "salary.subtitle": "Check your salary status and payment history",
    "salary.paid": "Paid",
    "salary.pending": "Pending",
    "salary.salary": "Salary",
    "salary.net": "Net salary:",
    "salary.gross": "Gross salary:",
    "salary.deposited": "Deposited on",
    "salary.primes": "Bonuses",
    "salary.deductions": "Deductions",
    "salary.history": "Payment History",
    "salary.column.period": "Period",
    "salary.column.brut": "Gross",
    "salary.column.net": "Net",
    "salary.column.date": "Date",
    "salary.column.status": "Status",
    "salary.column.actions": "Actions",
    "salary.loading": "Loading payment history...",
    "salary.no_payment": "No payments found.",
    "salary.no_salary": "No salary available.",
    "salary.prime_details": "Bonus Details",
    "salary.prime_total": "Total bonuses this month",
    "salary.prime_list": "Bonus list",
    "salary.prime_loading": "Loading bonuses…",
    "salary.prime_not_found": "No bonuses found yet.",
    "salary.deduction_details": "Deduction Details",
    "salary.deduction_total": "Total deductions this month",
    "salary.deduction_list": "Deduction list",
    "salary.deduction_loading": "Loading deductions…",
    "salary.deduction_not_found": "No deductions found yet.",
    "salary.total": "Total",
    "salary.close": "Close",
    "prime.open": "Click to view bonuses",
    "deduction.open": "Click to view deductions",
    "salary.download": "Download pay stub",
    "salary.no_bulletin": "No pay stub available",
    "common.type": "Type",
    "status.paid": "Paid",
    "status.pending": "Pending",
    "status.cancelled": "Cancelled",
  },
  ar: {
    "salary.title": "راتبي",
    "salary.subtitle": "تحقق من حالة راتبك وسجل المدفوعات",
    "salary.paid": "مدفوعة",
    "salary.pending": "قيد الانتظار",
    "salary.salary": "الراتب",
    "salary.net": "الراتب الصافي:",
    "salary.gross": "الراتب الإجمالي:",
    "salary.deposited": "تم الإيداع في",
    "salary.primes": "الحوافز",
    "salary.deductions": "الخصومات",
    "salary.history": "سجل المدفوعات",
    "salary.column.period": "الفترة",
    "salary.column.brut": "الإجمالي",
    "salary.column.net": "صافي",
    "salary.column.date": "التاريخ",
    "salary.column.status": "الحالة",
    "salary.column.actions": "الإجراءات",
    "salary.loading": "جاري تحميل سجل المدفوعات...",
    "salary.no_payment": "لم يتم العثور على أي مدفوعات.",
    "salary.no_salary": "لا يوجد راتب متاح.",
    "salary.prime_details": "تفاصيل الحوافز",
    "salary.prime_total": "إجمالي الحوافز هذا الشهر",
    "salary.prime_list": "قائمة الحوافز",
    "salary.prime_loading": "جاري تحميل الحوافز…",
    "salary.prime_not_found": "لم يتم العثور على حوافز حتى الآن.",
    "salary.deduction_details": "تفاصيل الخصومات",
    "salary.deduction_total": "إجمالي الخصومات هذا الشهر",
    "salary.deduction_list": "قائمة الخصومات",
    "salary.deduction_loading": "جاري تحميل الخصومات…",
    "salary.deduction_not_found": "لم يتم العثور على خصومات حتى الآن.",
    "salary.total": "المجموع",
    "salary.close": "إغلاق",
    "prime.open": "عرض الحوافز",
    "deduction.open": "عرض الخصومات",
    "salary.download": "تحميل الكشف",
    "salary.no_bulletin": "لا يوجد كشف متاح",
    "common.type": "النوع",
    "status.paid": "مدفوعة",
    "status.pending": "قيد الانتظار",
    "status.cancelled": "ملغاة",
  },
};

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string }> = {
  TND: { symbol: "DT" },
  EUR: { symbol: "€" },
  USD: { symbol: "$" },
};

function normalizeCurrency(raw?: string | null): CurrencyCode {
  const value = (raw ?? "").trim().toUpperCase();
  if (value === "TND" || value === "EUR" || value === "USD") return value;
  return "TND";
}

function normalizeSalaireStatus(raw?: string | null): "PAID" | "PENDING" | "CANCELLED" {
  const value = (raw ?? "").trim().toUpperCase();

  if (value === "PAID" || value === "PAYE" || value === "PAYÉ" || value === "PAID_AT") {
    return "PAID";
  }

  if (value === "CANCELLED" || value === "CANCELED" || value === "ANNULE" || value === "ANNULÉ") {
    return "CANCELLED";
  }

  return "PENDING";
}

function normaliseSalaire(raw: StoredSalaire): Salaire {
  const brut = Number(raw.brut ?? raw.salaire_brut ?? raw.salaire_base ?? 0);
  const primes = Number(raw.primes ?? raw.bonuses ?? 0);
  const deductions = Number(raw.deductions ?? 0);
  const net = Number(raw.net ?? raw.salaire_net ?? brut + primes - deductions);

  return {
    id: raw.id ?? `${raw.employee_id}-${raw.periode ?? raw.mois ?? Math.random()}`,
    employee_id: raw.employee_id ?? "—",
    periode: raw.periode ?? raw.mois ?? "—",
    brut,
    primes,
    deductions,
    net,
    date_paiement: raw.date_paiement ?? raw.paid_at ?? raw.date ?? raw.created_at ?? "",
    status: normalizeSalaireStatus(raw.status ?? raw.statut),
    devise: normalizeCurrency(raw.devise),
    fiche_url: raw.fiche_url ?? raw.bulletin_url,
  };
}

function formatDateShort(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatCurrency(amount: number, currency: CurrencyCode = "TND"): string {
  const symbol = CURRENCY_CONFIG[currency]?.symbol ?? "DT";
  return `${Number(amount || 0).toLocaleString("fr-FR")} ${symbol}`;
}

function StatusBadge({ status, t }: { status: Salaire["status"]; t: (key: string) => string }) {
  const normalized = normalizeSalaireStatus(status);

  const map = {
    PAID: {
      labelKey: "status.paid",
      className: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    },
    PENDING: {
      labelKey: "status.pending",
      className: "bg-amber-50 text-amber-700 border border-amber-200",
    },
    CANCELLED: {
      labelKey: "status.cancelled",
      className: "bg-rose-50 text-rose-700 border border-rose-200",
    },
  } as const;

  const item = map[normalized];

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${item.className}`}>
      <CheckCircleIcon className="h-3.5 w-3.5" />
      {t(item.labelKey)}
    </span>
  );
}

function CheckCircleIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function ClockIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function SalaireCard({
  periode,
  net,
  devise,
  sublabel,
  footerIcon,
  footerText,
  gradient,
  iconBg,
  isPaid,
}: {
  periode: string;
  net: number;
  devise?: CurrencyCode;
  sublabel: string;
  footerIcon: React.ReactNode;
  footerText: string;
  gradient: string;
  iconBg: string;
  isPaid: boolean;
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-lg ${gradient}`}>
      <div className={`absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full ${iconBg}`}>
        {isPaid ? <CheckCircleIcon className="h-6 w-6" /> : <ClockIcon className="h-6 w-6" />}
      </div>

      <p className="mb-1 text-xs text-white/80">{periode}</p>
      <p className="mb-1 text-2xl font-extrabold tracking-tight md:text-3xl">
        {formatCurrency(net, devise ?? "TND")}
      </p>
      <p className="mb-4 text-xs text-white/80">{sublabel}</p>

      <div className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold ${iconBg}`}>
        <div className="flex items-center gap-2">
          {footerIcon}
          {footerText}
        </div>
        <span>→</span>
      </div>
    </div>
  );
}

export default function MonSalairePage() {
  const { lang } = useApp();
  const l = (lang as Lang) ?? "fr";
  const t = (key: string) => pageTranslations[l][key] ?? key;
  const isArabic = l === "ar";

  const [salaires, setSalaires] = useState<Salaire[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPrimesModal, setShowPrimesModal] = useState(false);
  const [showDeductionsModal, setShowDeductionsModal] = useState(false);

  const [primesList, setPrimesList] = useState<Record<string, any>[]>([]);
  const [primesLoading, setPrimesLoading] = useState(false);
  const [primesError, setPrimesError] = useState<string | null>(null);

  const [deductionsList, setDeductionsList] = useState<Record<string, any>[]>([]);
  const [deductionsLoading, setDeductionsLoading] = useState(false);
  const [deductionsError, setDeductionsError] = useState<string | null>(null);

  const currentSalaire = salaires.find((s) => normalizeSalaireStatus(s.status) === "PAID") ?? salaires[0] ?? null;
  const primesTotal = currentSalaire?.primes ?? 0;
  const deductionsTotal = currentSalaire?.deductions ?? 0;

  const loadSalaries = async () => {
    setLoading(true);

    try {
      const employee = await resolveCurrentEmployee();

      if (!employee?.id) {
        setSalaires([]);
        return;
      }

      const employeeUrl = `${SALAIRES_API_BASE}/employee/${employee.id}`;
      let response = await fetch(employeeUrl, { headers: authHeaders() });

      if (!response.ok) {
        response = await fetch(`${SALAIRES_API_BASE}/`, { headers: authHeaders() });
      }

      if (!response.ok) {
        setSalaires([]);
        return;
      }

      const raw = await response.json();

      const records: StoredSalaire[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.results)
          ? raw.results
          : Array.isArray(raw?.items)
            ? raw.items
            : Array.isArray(raw?.data)
              ? raw.data
              : [];

      const processed = records.map(normaliseSalaire);

      const filtered = processed.filter(
        (item) => String(item.employee_id) === String(employee.id),
      );

      setSalaires(filtered);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSalaries();
  }, []);

  useEffect(() => {
    if (!showPrimesModal || !currentSalaire) return;

    const fetchPrimes = async () => {
      setPrimesLoading(true);
      setPrimesError(null);

      try {
        const res = await fetch(`${PRIMES_API_BASE}/employee/${currentSalaire.employee_id}`, {
          headers: authHeaders(),
        });

        if (!res.ok) throw new Error(`API primes ${res.status}`);

        const raw = await res.json();
        setPrimesList(Array.isArray(raw) ? raw : []);
      } catch (err: any) {
        setPrimesError(err?.message ?? String(err));
        setPrimesList([]);
      } finally {
        setPrimesLoading(false);
      }
    };

    void fetchPrimes();
  }, [showPrimesModal, currentSalaire]);

  useEffect(() => {
    if (!showDeductionsModal || !currentSalaire) return;

    const fetchDeductions = async () => {
      setDeductionsLoading(true);
      setDeductionsError(null);

      try {
        const res = await fetch(`${DEDUCTIONS_API_BASE}/employee/${currentSalaire.employee_id}`, {
          headers: authHeaders(),
        });

        if (!res.ok) throw new Error(`API deductions ${res.status}`);

        const raw = await res.json();
        setDeductionsList(Array.isArray(raw) ? raw : []);
      } catch (err: any) {
        setDeductionsError(err?.message ?? String(err));
        setDeductionsList([]);
      } finally {
        setDeductionsLoading(false);
      }
    };

    void fetchDeductions();
  }, [showDeductionsModal, currentSalaire]);

  return (
    <main className="min-h-screen flex-1 bg-[#f6f7fb] px-6 py-6 md:px-10" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-6xl">
        <section className="mt-4 overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)]">
          <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-8 py-8 md:px-10 md:py-10">
            <div className="flex flex-col gap-6 text-white md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="text-3xl font-extrabold leading-tight">{t("salary.title")}</h1>
                <p className="mt-2 text-sm text-white/80">{t("salary.subtitle")}</p>
              </div>

              <div className="flex flex-wrap gap-3">
                {[
                  {
                    labelKey: "salary.paid",
                    count: salaires.filter((s) => normalizeSalaireStatus(s.status) === "PAID").length,
                    color: "border-emerald-300/30 bg-emerald-400/20 text-emerald-100",
                  },
                  {
                    labelKey: "salary.pending",
                    count: salaires.filter((s) => normalizeSalaireStatus(s.status) === "PENDING").length,
                    color: "border-amber-300/30 bg-amber-400/20 text-amber-100",
                  },
                ].map(({ labelKey, count, color }) => (
                  <div key={labelKey} className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-semibold backdrop-blur-sm ${color}`}>
                    <span className="text-lg font-extrabold">{count}</span>
                    <span className="font-normal opacity-90">{t(labelKey)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="px-6 py-6 md:px-8 md:py-8">
            <div className="mb-8">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {currentSalaire ? (
                  <SalaireCard
                    periode={`${t("salary.salary")} ${currentSalaire.periode}`}
                    net={currentSalaire.net}
                    devise={currentSalaire.devise}
                    sublabel={`${t("salary.gross")} ${formatCurrency(currentSalaire.brut, currentSalaire.devise ?? "TND")}`}
                    footerIcon={<CheckCircleIcon className="h-4 w-4" />}
                    footerText={`${t("salary.deposited")} ${formatDateShort(currentSalaire.date_paiement)}`}
                    gradient="bg-gradient-to-br from-green-500 to-green-600"
                    iconBg="bg-white/20"
                    isPaid={true}
                  />
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-500">
                    {t("salary.no_salary")}
                  </div>
                )}

                <div onClick={() => setShowPrimesModal(true)} className="cursor-pointer">
                  <SalaireCard
                    periode={`${t("salary.primes")} ${currentSalaire?.periode ?? ""}`}
                    net={primesTotal}
                    devise={currentSalaire?.devise}
                    sublabel={t("salary.prime_total")}
                    footerIcon={<CheckCircleIcon className="h-4 w-4" />}
                    footerText={t("prime.open")}
                    gradient="bg-gradient-to-br from-orange-500 to-orange-600"
                    iconBg="bg-white/20"
                    isPaid={true}
                  />
                </div>

                <div onClick={() => setShowDeductionsModal(true)} className="cursor-pointer">
                  <SalaireCard
                    periode={`${t("salary.deductions")} ${currentSalaire?.periode ?? ""}`}
                    net={deductionsTotal}
                    devise={currentSalaire?.devise}
                    sublabel={t("salary.deduction_total")}
                    footerIcon={<CheckCircleIcon className="h-4 w-4" />}
                    footerText={t("deduction.open")}
                    gradient="bg-gradient-to-br from-red-500 to-red-600"
                    iconBg="bg-white/20"
                    isPaid={true}
                  />
                </div>
              </div>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-6 text-sm text-slate-500">
                {t("salary.loading")}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200/70">
                <div className="border-b border-slate-200 bg-white px-6 py-4">
                  <h2 className="text-base font-bold text-slate-800">{t("salary.history")}</h2>
                </div>

                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      {[
                        "salary.column.period",
                        "salary.column.brut",
                        "salary.column.net",
                        "salary.column.date",
                        "salary.column.status",
                        "salary.column.actions",
                      ].map((key) => (
                        <th key={key} className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-widest text-slate-500">
                          {t(key)}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {salaires.map((salaire, index) => (
                      <tr key={salaire.id} className={`border-b border-slate-100 transition-colors hover:bg-slate-50/60 ${index === salaires.length - 1 ? "border-b-0" : ""}`}>
                        <td className="px-5 py-4 font-semibold text-slate-800">{salaire.periode}</td>
                        <td className="px-5 py-4 tabular-nums text-slate-600">{formatCurrency(salaire.brut, salaire.devise ?? "TND")}</td>
                        <td className="px-5 py-4 font-bold tabular-nums text-emerald-600">{formatCurrency(salaire.net, salaire.devise ?? "TND")}</td>
                        <td className="px-5 py-4 tabular-nums text-slate-600">{formatDateShort(salaire.date_paiement)}</td>
                        <td className="px-5 py-4"><StatusBadge status={salaire.status} t={t} /></td>
                        <td className="px-5 py-4">
                          {salaire.fiche_url ? (
                            <a href={salaire.fiche_url} target="_blank" rel="noopener noreferrer" title={t("salary.download")} className="inline-flex items-center justify-center rounded-xl bg-blue-50 p-2 text-blue-500 transition hover:bg-blue-100">
                              <DownloadIcon />
                            </a>
                          ) : (
                            <button type="button" title={t("salary.no_bulletin")} disabled className="inline-flex cursor-not-allowed items-center justify-center rounded-xl bg-slate-100 p-2 text-slate-300">
                              <DownloadIcon />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}

                    {salaires.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                          {t("salary.no_payment")}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {showPrimesModal && (
            <Modal title={t("salary.prime_details")} onClose={() => setShowPrimesModal(false)} buttonClass="bg-orange-500 hover:bg-orange-600" closeText={t("salary.close")}>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="font-medium text-slate-700">{t("salary.prime_total")}</span>
                <span className="font-bold text-orange-600">{formatCurrency(primesTotal, currentSalaire?.devise ?? "TND")}</span>
              </div>

              <h4 className="mb-2 mt-4 text-sm font-semibold text-slate-700">{t("salary.prime_list")}</h4>

              {primesLoading ? (
                <div className="text-sm text-slate-500">{t("salary.prime_loading")}</div>
              ) : primesError ? (
                <div className="text-sm text-rose-600">Erreur: {primesError}</div>
              ) : primesList.length === 0 ? (
                <div className="text-sm text-slate-500">{t("salary.prime_not_found")}</div>
              ) : (
                <ul className="max-h-60 space-y-3 overflow-auto">
                  {primesList.map((prime, index) => {
                    const montant = Number(prime.montant ?? prime.amount ?? 0);
                    const nom = prime.nom_complet ?? prime.nom ?? prime.name ?? "Prime";
                    const type = prime.type ?? prime.prime_type ?? "";
                    const description = prime.description ?? "";

                    return (
                      <li key={prime.id ?? index} className="rounded-lg border border-slate-200 bg-white p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-slate-800">{nom}</div>
                            {type ? <div className="mt-1 text-xs text-slate-500">{t("common.type")}: {type}</div> : null}
                            {description ? <div className="mt-2 text-xs italic text-slate-600">{description}</div> : null}
                          </div>
                          <div className="shrink-0 text-sm font-bold text-orange-600">
                            {formatCurrency(montant, currentSalaire?.devise ?? "TND")}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Modal>
          )}

          {showDeductionsModal && (
            <Modal title={t("salary.deduction_details")} onClose={() => setShowDeductionsModal(false)} buttonClass="bg-red-500 hover:bg-red-600" closeText={t("salary.close")}>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                <span className="font-medium text-slate-700">{t("salary.deduction_total")}</span>
                <span className="font-bold text-red-600">{formatCurrency(deductionsTotal, currentSalaire?.devise ?? "TND")}</span>
              </div>

              <h4 className="mb-2 mt-4 text-sm font-semibold text-slate-700">{t("salary.deduction_list")}</h4>

              {deductionsLoading ? (
                <div className="text-sm text-slate-500">{t("salary.deduction_loading")}</div>
              ) : deductionsError ? (
                <div className="text-sm text-rose-600">Erreur: {deductionsError}</div>
              ) : deductionsList.length === 0 ? (
                <div className="text-sm text-slate-500">{t("salary.deduction_not_found")}</div>
              ) : (
                <ul className="max-h-60 space-y-3 overflow-auto">
                  {deductionsList.map((deduction, index) => {
                    const montant = Number(deduction.montant ?? deduction.amount ?? 0);
                    const motif = deduction.motif ?? deduction.type ?? "Déduction";
                    const description = deduction.description ?? "";

                    return (
                      <li key={deduction.id ?? index} className="rounded-lg border border-slate-200 bg-white p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-slate-800">{motif}</div>
                            {description ? <div className="mt-2 text-xs italic text-slate-600">{description}</div> : null}
                          </div>
                          <div className="shrink-0 text-sm font-bold text-red-600">
                            {formatCurrency(montant, currentSalaire?.devise ?? "TND")}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Modal>
          )}
        </section>
      </div>
    </main>
  );
}

function Modal({
  title,
  children,
  onClose,
  closeText,
  buttonClass,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  closeText: string;
  buttonClass: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-800">{title}</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-700">✕</button>
        </div>

        <div className="space-y-3">{children}</div>

        <button onClick={onClose} className={`mt-6 w-full rounded-lg px-4 py-2 font-semibold text-white ${buttonClass}`}>
          {closeText}
        </button>
      </div>
    </div>
  );
}
