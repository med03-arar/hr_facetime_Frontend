"use client";

import SubscriptionLock from "@/components/subscription/SubscriptionLock";
import { useEffect, useState } from "react";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const SALAIRES_API_BASE =
  process.env.NEXT_PUBLIC_SALAIRES_API_BASE ?? `${API_ORIGIN}/api/v1/salaires`;
const PRIMES_API_BASE =
  process.env.NEXT_PUBLIC_PRIMES_API_BASE ?? `${API_ORIGIN}/api/v1/primes`;
const DEDUCTIONS_API_BASE =
  process.env.NEXT_PUBLIC_DEDUCTIONS_API_BASE ?? `${API_ORIGIN}/api/v1/deductions`;

// ─── Types ────────────────────────────────────────────────────────────────────

type CurrencyCode = "TND" | "EUR" | "USD";

type SalaireStatus = "paid" | "pending" | "processed";

type Salaire = {
  id: string | number;
  employee_id: string;
  nom_complet: string;
  dept: string;
  periode: string;
  salaire_base: number;
  primes: number;
  deductions: number;
  net: number;
  devise?: CurrencyCode;
  status: SalaireStatus;
  paid_at?: string;
};

type StoredSalaire = {
  id?: string | number;
  employee_id?: string;
  nom_complet?: string;
  name?: string;
  dept?: string;
  department?: string;
  periode?: string;
  period?: string;
  salaire_base?: number;
  base_salary?: number;
  primes?: number;
  bonuses?: number;
  deductions?: number;
  net?: number;
  net_salary?: number;
  devise?: string;
  status?: SalaireStatus;
  paid_at?: string;
  payment_date?: string;
};

type PrimeForm = {
  nom_complet: string;
  employee_id: string;
  montant: string;
  type: string;
  description: string;
};

type DeductionForm = {
  nom_complet: string;
  employee_id: string;
  montant: string;
  motif: string;
  description: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_LABELS: Record<SalaireStatus, string> = {
  paid: "Payé",
  pending: "En Attente",
  processed: "Traité",
};

const ALL_MONTHS = [
  "Tous les mois",
  "January 2026",
  "February 2026",
  "March 2026",
  "April 2026",
];

const PRIME_TYPES = [
  "Performance",
  "Ancienneté",
  "Transport",
  "Repas",
  "Exceptionnelle",
  "Autre",
];

const emptyPrimeForm: PrimeForm = {
  nom_complet: "",
  employee_id: "",
  montant: "",
  type: "Performance",
  description: "",
};

const emptyDeductionForm: DeductionForm = {
  nom_complet: "",
  employee_id: "",
  montant: "",
  motif: "Retenue",
  description: "",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function normalise(raw: StoredSalaire): Salaire {
  const base = raw.salaire_base ?? raw.base_salary ?? 0;
  const primes = raw.primes ?? raw.bonuses ?? 0;
  const deductions = raw.deductions ?? 0;
  return {
    id: raw.id ?? Math.random(),
    employee_id: String(raw.employee_id ?? "—"),
    nom_complet: raw.nom_complet ?? raw.name ?? "—",
    dept: raw.dept ?? raw.department ?? "—",
    periode: raw.periode ?? raw.period ?? "—",
    salaire_base: base,
    primes,
    deductions,
    net: raw.net ?? raw.net_salary ?? base + primes - deductions,
    devise: normalizeCurrency(raw.devise),
    status: raw.status ?? "pending",
    paid_at: raw.paid_at ?? raw.payment_date,
  };
}

const CURRENCY_CONFIG: Record<CurrencyCode, { label: string; symbol: string }> = {
  TND: { label: "TND", symbol: "DT" },
  EUR: { label: "EUR", symbol: "€" },
  USD: { label: "USD", symbol: "$" },
};

function normalizeCurrency(raw?: string | null): CurrencyCode {
  const value = (raw ?? "").trim().toUpperCase();
  if (value === "TND" || value === "EUR" || value === "USD") return value;
  return "EUR";
}

function formatCurrency(n: number, currency: CurrencyCode): string {
  return `${n.toLocaleString("fr-FR")} ${CURRENCY_CONFIG[currency].symbol}`;
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function jsonAuthHeaders(): HeadersInit {
  const headers = new Headers(getAuthHeaders());
  headers.set("Content-Type", "application/json");
  return headers;
}


function buildApiPayload(
  salaire: Salaire
): Record<string, string | number | null> {
  return {
    id: salaire.id,
    employee_id: salaire.employee_id,
    nom_complet: salaire.nom_complet,
    name: salaire.nom_complet,
    dept: salaire.dept,
    department: salaire.dept,
    periode: salaire.periode,
    period: salaire.periode,
    salaire_base: salaire.salaire_base,
    base_salary: salaire.salaire_base,
    primes: salaire.primes,
    bonuses: salaire.primes,
    deductions: salaire.deductions,
    net: salaire.net,
    net_salary: salaire.net,
    devise: salaire.devise ?? "EUR",
    status: salaire.status,
    paid_at: salaire.paid_at ?? null,
    payment_date: salaire.paid_at ?? null,
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({
  status,
  onChange,
}: {
  status: SalaireStatus;
  onChange: (s: SalaireStatus) => void;
}) {
  const map: Record<SalaireStatus, string> = {
    paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    processed: "bg-blue-50 text-blue-700 border-blue-200",
  };
  return (
    <div className="relative inline-flex items-center gap-1">
      <select
        value={status}
        onChange={(e) => onChange(e.target.value as SalaireStatus)}
        className={`appearance-none rounded-full border px-3 py-1 text-xs font-semibold pr-7 outline-none cursor-pointer transition ${map[status]}`}
      >
        {(Object.keys(STATUS_LABELS) as SalaireStatus[]).map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <svg
        className="pointer-events-none absolute right-2 h-3 w-3 opacity-60"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: string;
  color: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm flex flex-col gap-3">
      <span className="text-sm font-medium text-slate-500">{label}</span>
      <div className={`flex items-center gap-2 text-2xl font-extrabold ${color}`}>
        {icon}
        {value}
      </div>
    </div>
  );
}

function IconEdit() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function IconDelete() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}

// ─── Modal: Ajouter une prime ─────────────────────────────────────────────────

function Modal({
  onClose,
  onSave,
  salaires,
}: {
  onClose: () => void;
  onSave: (form: PrimeForm) => Promise<void>;
  salaires: Salaire[];
}) {
  const [form, setForm] = useState<PrimeForm>(emptyPrimeForm);
  const [customType, setCustomType] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const f =
    (k: keyof PrimeForm) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >
    ) => {
      setForm((prev) => ({ ...prev, [k]: e.target.value }));
      setError(null);

      if (k === "employee_id") {
        const match = salaires.find(
          (s) => s.employee_id === e.target.value.trim()
        );
        if (match) {
          setForm((prev) => ({
            ...prev,
            employee_id: e.target.value,
            nom_complet: match.nom_complet,
          }));
        }
      }

      if (k === "nom_complet") {
        const match = salaires.find(
          (s) =>
            s.nom_complet.toLowerCase() === e.target.value.trim().toLowerCase()
        );
        if (match) {
          setForm((prev) => ({
            ...prev,
            nom_complet: e.target.value,
            employee_id: match.employee_id,
          }));
        }
      }
    };

  const handleSave = async () => {
    if (!form.nom_complet.trim()) return setError("Le nom complet est requis");
    if (!form.employee_id.trim()) return setError("L'ID employé est requis");
    if (!form.montant) return setError("Le montant est requis");

    const montantNum = parseFloat(form.montant);
    if (isNaN(montantNum) || montantNum <= 0)
      return setError("Le montant doit être supérieur à 0");

    const exists = salaires.some(
      (s) =>
        s.employee_id === form.employee_id.trim() ||
        s.nom_complet.toLowerCase() === form.nom_complet.trim().toLowerCase()
    );
    if (!exists)
      return setError(
        "Employé introuvable. Vérifiez le nom ou l'ID employé."
      );

    if (form.type === "Autre" && !customType.trim()) {
      return setError("Veuillez entrer un type personnalisé");
    }

    setSaving(true);
    try {
      const finalForm = {
        ...form,
        type: form.type === "Autre" ? customType.trim() : form.type,
      };
      await onSave(finalForm);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur lors de l'enregistrement"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200/70 overflow-hidden">
        <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-6 py-5 text-white">
          <h2 className="text-lg font-extrabold">Ajouter une prime</h2>
          <p className="text-white/70 text-sm mt-0.5">
            Renseignez les informations de la prime
          </p>
        </div>
        <div className="px-6 py-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Nom complet */}
            <label className="col-span-2 block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Nom complet <span className="text-rose-500">*</span>
              </span>
              <input
                type="text"
                value={form.nom_complet}
                onChange={f("nom_complet")}
                placeholder="ex : Sarah Johnson"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>

            {/* ID Employé */}
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                ID Employé <span className="text-rose-500">*</span>
              </span>
              <input
                type="text"
                value={form.employee_id}
                onChange={f("employee_id")}
                placeholder="ex : EMP001"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>

            {/* Montant */}
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Montant (€) <span className="text-rose-500">*</span>
              </span>
              <input
                type="number"
                min="0"
                value={form.montant}
                onChange={f("montant")}
                placeholder="ex : 500"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>

            {/* Type — conditionally show custom input */}
            {form.type === "Autre" ? (
              <>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Type
                  </span>
                  <select
                    value={form.type}
                    onChange={f("type")}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                  >
                    {PRIME_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Autre (spécifier)
                  </span>
                  <input
                    type="text"
                    value={customType}
                    onChange={(e) => setCustomType(e.target.value)}
                    placeholder="ex : Bonus performance"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                  />
                </label>
              </>
            ) : (
              <label className="col-span-2 block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">
                  Type
                </span>
                <select
                  value={form.type}
                  onChange={f("type")}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                >
                  {PRIME_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            )}

            {/* Description */}
            <label className="col-span-2 block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Description
              </span>
              <textarea
                rows={3}
                value={form.description}
                onChange={f("description")}
                placeholder="Décrivez la raison de la prime..."
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none resize-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>
          </div>

          {error && (
            <div className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 rounded-2xl bg-[#1565ff] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#1565ff]/25 transition hover:bg-[#0f4fd2] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Modal: Ajouter une déduction ─────────────────────────────────────────────

function DeductionModal({
  onClose,
  onSave,
  salaires,
}: {
  onClose: () => void;
  onSave: (form: DeductionForm) => Promise<void>;
  salaires: Salaire[];
}) {
  const [form, setForm] = useState<DeductionForm>(emptyDeductionForm);
  const [customMotif, setCustomMotif] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const f =
    (k: keyof DeductionForm) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >
    ) => {
      setForm((prev) => ({ ...prev, [k]: e.target.value }));
      setError(null);

      if (k === "employee_id") {
        const match = salaires.find(
          (s) => s.employee_id === e.target.value.trim()
        );
        if (match) {
          setForm((prev) => ({
            ...prev,
            employee_id: e.target.value,
            nom_complet: match.nom_complet,
          }));
        }
      }

      if (k === "nom_complet") {
        const match = salaires.find(
          (s) =>
            s.nom_complet.toLowerCase() === e.target.value.trim().toLowerCase()
        );
        if (match) {
          setForm((prev) => ({
            ...prev,
            nom_complet: e.target.value,
            employee_id: match.employee_id,
          }));
        }
      }
    };

  const handleSave = async () => {
    if (!form.nom_complet.trim()) return setError("Le nom complet est requis");
    if (!form.employee_id.trim()) return setError("L'ID employé est requis");
    if (!form.montant) return setError("Le montant est requis");

    const montantNum = parseFloat(form.montant);
    if (isNaN(montantNum) || montantNum <= 0)
      return setError("Le montant doit être supérieur à 0");

    const exists = salaires.some(
      (s) =>
        s.employee_id === form.employee_id.trim() ||
        s.nom_complet.toLowerCase() === form.nom_complet.trim().toLowerCase()
    );
    if (!exists)
      return setError(
        "Employé introuvable. Vérifiez le nom ou l'ID employé."
      );

    if (form.motif === "Autre" && !customMotif.trim())
      return setError("Veuillez entrer un motif personnalisé");

    setSaving(true);
    try {
      const finalForm = {
        ...form,
        motif: form.motif === "Autre" ? customMotif.trim() : form.motif,
      };
      await onSave(finalForm);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur lors de l'enregistrement"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200/70 overflow-hidden">
        <div className="bg-gradient-to-r from-[#ef4444] via-[#f97316] to-[#fb7185] px-6 py-5 text-white">
          <h2 className="text-lg font-extrabold">Ajouter une déduction</h2>
          <p className="text-white/70 text-sm mt-0.5">
            Renseignez les informations de la déduction
          </p>
        </div>
        <div className="px-6 py-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Nom complet */}
            <label className="col-span-2 block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Nom complet <span className="text-rose-500">*</span>
              </span>
              <input
                type="text"
                value={form.nom_complet}
                onChange={f("nom_complet")}
                placeholder="ex : Sarah Johnson"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ef4444] focus:ring-4 focus:ring-[#ef4444]/10"
              />
            </label>

            {/* ID Employé */}
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                ID Employé <span className="text-rose-500">*</span>
              </span>
              <input
                type="text"
                value={form.employee_id}
                onChange={f("employee_id")}
                placeholder="ex : EMP001"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ef4444] focus:ring-4 focus:ring-[#ef4444]/10"
              />
            </label>

            {/* Montant */}
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Montant (€) <span className="text-rose-500">*</span>
              </span>
              <input
                type="number"
                min="0"
                value={form.montant}
                onChange={f("montant")}
                placeholder="ex : 100"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ef4444] focus:ring-4 focus:ring-[#ef4444]/10"
              />
            </label>

            {/* Motif — conditionally show custom input */}
            {form.motif === "Autre" ? (
              <>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Motif
                  </span>
                  <select
                    value={form.motif}
                    onChange={f("motif")}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ef4444] focus:ring-4 focus:ring-[#ef4444]/10"
                  >
                    {["Retenue", "Absence", "Avance", "Régularisation", "Autre"].map(
                      (item) => (
                        <option key={item}>{item}</option>
                      )
                    )}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-slate-700">
                    Autre (spécifier)
                  </span>
                  <input
                    type="text"
                    value={customMotif}
                    onChange={(e) => setCustomMotif(e.target.value)}
                    placeholder="ex : Pénalité retard"
                    className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ef4444] focus:ring-4 focus:ring-[#ef4444]/10"
                  />
                </label>
              </>
            ) : (
              <label className="col-span-2 block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">
                  Motif
                </span>
                <select
                  value={form.motif}
                  onChange={f("motif")}
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#ef4444] focus:ring-4 focus:ring-[#ef4444]/10"
                >
                  {["Retenue", "Absence", "Avance", "Régularisation", "Autre"].map(
                    (item) => (
                      <option key={item}>{item}</option>
                    )
                  )}
                </select>
              </label>
            )}

            {/* Description */}
            <label className="col-span-2 block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Description
              </span>
              <textarea
                rows={3}
                value={form.description}
                onChange={f("description")}
                placeholder="Décrivez le motif de la déduction..."
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none resize-none focus:border-[#ef4444] focus:ring-4 focus:ring-[#ef4444]/10"
              />
            </label>
          </div>

          {error && (
            <div className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 rounded-2xl bg-[#ef4444] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#ef4444]/25 transition hover:bg-[#dc2626] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Modal: Modifier le salaire ───────────────────────────────────────────────

type EditForm = {
  employee_id: string;
  nom_complet: string;
  dept: string;
  periode: string;
  salaire_base: string;
  primes: string;
  deductions: string;
  status: SalaireStatus;
};

function EditModal({
  salaire,
  onClose,
  onSave,
}: {
  salaire: Salaire;
  onClose: () => void;
  onSave: (s: Salaire) => Promise<void> | void;
}) {
  const [form, setForm] = useState<EditForm>({
    employee_id: salaire.employee_id,
    nom_complet: salaire.nom_complet,
    dept: salaire.dept,
    periode: salaire.periode,
    salaire_base: String(salaire.salaire_base),
    primes: String(salaire.primes),
    deductions: String(salaire.deductions),
    status: salaire.status,
  });

  const f =
    (k: keyof EditForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [k]: e.target.value }));

  const handleSave = async () => {
    const salaireBase = parseFloat(form.salaire_base) || 0;
    const primes = parseFloat(form.primes) || 0;
    const deductions = parseFloat(form.deductions) || 0;

    await onSave({
      ...salaire,
      employee_id: form.employee_id,
      nom_complet: form.nom_complet,
      dept: form.dept,
      periode: form.periode,
      salaire_base: salaireBase,
      primes,
      deductions,
      net: salaireBase + primes - deductions,
      status: form.status,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200/70 overflow-hidden">
        <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-6 py-5 text-white">
          <h2 className="text-lg font-extrabold">Modifier le salaire</h2>
          <p className="text-white/70 text-sm mt-0.5">
            Mettez à jour les données du salaire
          </p>
        </div>
        <div className="px-6 py-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <label className="col-span-2 block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Nom complet
              </span>
              <input
                type="text"
                value={form.nom_complet}
                onChange={f("nom_complet")}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                ID Employé
              </span>
              <input
                type="text"
                value={form.employee_id}
                onChange={f("employee_id")}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Département
              </span>
              <input
                type="text"
                value={form.dept}
                onChange={f("dept")}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Période
              </span>
              <input
                type="text"
                value={form.periode}
                onChange={f("periode")}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Salaire de base (€)
              </span>
              <input
                type="number"
                value={form.salaire_base}
                onChange={f("salaire_base")}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Primes (€)
              </span>
              <input
                type="number"
                value={form.primes}
                onChange={f("primes")}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Déductions (€)
              </span>
              <input
                type="number"
                value={form.deductions}
                onChange={f("deductions")}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">
                Statut
              </span>
              <select
                value={form.status}
                onChange={f("status")}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
              >
                {(Object.keys(STATUS_LABELS) as SalaireStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              className="flex-1 rounded-2xl bg-[#1565ff] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#1565ff]/25 transition hover:bg-[#0f4fd2]"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GestionSalairesPage() {
  const [salaires, setSalaires] = useState<Salaire[]>([]);
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState<CurrencyCode>("EUR");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | SalaireStatus>("all");
  const [filterMonth, setFilterMonth] = useState("Tous les mois");
  const [showModal, setShowModal] = useState(false);
  const [showDeductionModal, setShowDeductionModal] = useState(false);
  const [editingSalaire, setEditingSalaire] = useState<Salaire | null>(null);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // ── Load ──────────────────────────────────────────────────────────────────

  const loadSalaires = async () => {
    try {
      const res = await fetch(`${SALAIRES_API_BASE}/`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error(`API ${res.status}`);
      const raw = await res.json();
      const records: StoredSalaire[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.results)
        ? raw.results
        : Array.isArray(raw?.items)
        ? raw.items
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      const normalised = records.map(normalise);
      setSalaires(normalised);
      setCurrency(normalise(records[0] ?? { devise: "EUR" } as StoredSalaire).devise ?? "EUR");
    } catch (error) {
      console.error("Erreur chargement salaires:", error);
      setStatus({
        type: "error",
        message: "Erreur lors du chargement des salaires",
      });
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadSalaires();
      setLoading(false);
    };
    init();
  }, []);

  // ── Status change ─────────────────────────────────────────────────────────

  const handleStatusChange = async (
    id: string | number,
    newStatus: SalaireStatus
  ) => {
    const nextDate =
      newStatus === "paid" ? new Date().toISOString().slice(0, 10) : null;
    const current = salaires.find((s) => s.id === id);

    try {
      await fetch(`${SALAIRES_API_BASE}/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          ...(current
            ? buildApiPayload({
                ...current,
                status: newStatus,
                paid_at: nextDate ?? undefined,
              })
            : { id, status: newStatus, paid_at: nextDate }),
          status: newStatus,
          paid_at: nextDate,
          payment_date: nextDate,
        }),
      });
    } catch {
      /* local update anyway */
    }

    setSalaires((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status: newStatus, paid_at: nextDate ?? s.paid_at }
          : s
      )
    );
    setStatus({
      type: "success",
      message: `Statut mis à jour : ${STATUS_LABELS[newStatus]}`,
    });
  };

  const handleCurrencyChange = async (
    newDevise: CurrencyCode
  ) => {
    const requests = salaires.map((current) =>
      fetch(`${SALAIRES_API_BASE}/${current.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          ...buildApiPayload({ ...current, devise: newDevise }),
          devise: newDevise,
        }),
      })
    );

    await Promise.allSettled(requests);

    setCurrency(newDevise);
    setSalaires((prev) => prev.map((s) => ({ ...s, devise: newDevise })));
    setStatus({
      type: "success",
      message: `Devise mise à jour pour tous les salaires : ${CURRENCY_CONFIG[newDevise].label}`,
    });
  };

  // ── Add prime ─────────────────────────────────────────────────────────────

  const handleAdd = async (form: PrimeForm) => {
    const montantNum = parseFloat(form.montant);
    const nomTrim = String(form.nom_complet || "").trim();
    const typeTrim = String(form.type || "Performance").trim();
    const descTrim = String(form.description || "").trim();

    const foundEmployee = salaires.find(
      (s) =>
        s.nom_complet.toLowerCase() === nomTrim.toLowerCase() ||
        s.employee_id === form.employee_id.trim()
    );

    if (!foundEmployee) {
      throw new Error(
        `Employé "${nomTrim}" non trouvé dans la liste des salaires`
      );
    }

    const empId = foundEmployee.employee_id;
    let empIdToSend: number | string = empId;
    const asNum = parseInt(String(empId).trim(), 10);
    if (!isNaN(asNum)) empIdToSend = asNum;

    const primePayload = {
      employee_id: empIdToSend,
      nom_complet: nomTrim,
      montant: montantNum,
      type: typeTrim,
      description: descTrim || `Prime - ${nomTrim}`,
    };

    console.log(
      "POST prime →",
      `${PRIMES_API_BASE}/`,
      JSON.stringify(primePayload, null, 2)
    );

    const res = await fetch(`${PRIMES_API_BASE}/`, {
      method: "POST",
      headers: jsonAuthHeaders(),
      body: JSON.stringify(primePayload),
    });

    const responseText = await res.text();
    console.log("Réponse API primes:", res.status, responseText);

    if (!res.ok) {
      throw new Error(`Erreur API ${res.status} : ${responseText}`);
    }

    await loadSalaires();

    setStatus({
      type: "success",
      message: `Prime de ${formatCurrency(montantNum, currency)} ajoutée avec succès pour ${nomTrim}.`,
    });
  };

  // ── Add deduction ─────────────────────────────────────────────────────────

  const handleAddDeduction = async (form: DeductionForm) => {
    const montantNum = parseFloat(form.montant);
    const nomTrim = String(form.nom_complet || "").trim();
    const motifTrim = String(form.motif || "Retenue").trim();
    const descTrim = String(form.description || "").trim();

    const foundEmployee = salaires.find(
      (s) =>
        s.nom_complet.toLowerCase() === nomTrim.toLowerCase() ||
        s.employee_id === form.employee_id.trim()
    );

    if (!foundEmployee) {
      throw new Error(
        `Employé "${nomTrim}" non trouvé dans la liste des salaires`
      );
    }

    const empId = foundEmployee.employee_id;
    let empIdToSend: number | string = empId;
    const asNum = parseInt(String(empId).trim(), 10);
    if (!isNaN(asNum)) empIdToSend = asNum;

    const deductionPayload: Record<string, unknown> = {
      employee_id: empIdToSend,
      nom_complet: nomTrim,
      montant: montantNum,
      motif: motifTrim,
      description: descTrim || undefined,
    };

    const res = await fetch(`${DEDUCTIONS_API_BASE}/`, {
      method: "POST",
      headers: jsonAuthHeaders(),
      body: JSON.stringify(deductionPayload),
    });

    const resText = await res.text();
    if (!res.ok) {
      throw new Error(`Erreur API deductions ${res.status} : ${resText}`);
    }

    const updatedDeductions = foundEmployee.deductions + montantNum;
    const updatedSalary: Salaire = {
      ...foundEmployee,
      deductions: updatedDeductions,
      net:
        foundEmployee.salaire_base +
        foundEmployee.primes -
        updatedDeductions,
    };

    await handleUpdate(updatedSalary);

    setStatus({
      type: "success",
      message: `Déduction de ${formatCurrency(montantNum, currency)} ajoutée pour ${nomTrim}${
        descTrim ? ` (${descTrim})` : ` (${motifTrim})`
      }.`,
    });
  };

  // ── Edit ──────────────────────────────────────────────────────────────────

  const handleEdit = (s: Salaire) => setEditingSalaire(s);

  const handleUpdate = async (updated: Salaire) => {
    try {
      await fetch(`${SALAIRES_API_BASE}/${updated.id}`, {
        method: "PATCH",
        headers: jsonAuthHeaders(),
        body: JSON.stringify(buildApiPayload(updated)),
      });
    } catch {
      /* keep local update */
    }

    setSalaires((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
    setStatus({
      type: "success",
      message: `Salaire de ${updated.nom_complet} modifié avec succès.`,
    });
  };

  // ── Delete ────────────────────────────────────────────────────────────────

  const handleDelete = async (id: string | number) => {
    try {
      await fetch(`${SALAIRES_API_BASE}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
    } catch {
      /* local update anyway */
    }
    setSalaires((prev) => prev.filter((s) => s.id !== id));
    setStatus({ type: "success", message: "Salaire supprimé avec succès" });
  };

  // ── Export CSV ────────────────────────────────────────────────────────────

  const handleExport = () => {
    const headers = [
      "ID",
      "Employé",
      "Département",
      "Période",
      "Base",
      "Primes",
      "Déductions",
      "Net",
      "Statut",
    ];
    const rows = filtered.map((s) => [
      s.employee_id,
      s.nom_complet,
      s.dept,
      s.periode,
      s.salaire_base,
      s.primes,
      s.deductions,
      s.net,
      STATUS_LABELS[s.status],
    ]);
    const csv = [headers, ...rows].map((r) => r.join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "salaires.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Filter ────────────────────────────────────────────────────────────────

  const filtered = salaires.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch =
      s.nom_complet.toLowerCase().includes(q) ||
      s.employee_id.toLowerCase().includes(q);
    const matchStatus = filterStatus === "all" || s.status === filterStatus;
    const matchMonth =
      filterMonth === "Tous les mois" || s.periode === filterMonth;
    return matchSearch && matchStatus && matchMonth;
  });

  // ── Stats ─────────────────────────────────────────────────────────────────

  const masseSalariale = salaires.reduce((acc, s) => acc + s.net, 0);
  const totalPaid = salaires
    .filter((s) => s.status === "paid")
    .reduce((acc, s) => acc + s.net, 0);
  const totalPending = salaires
    .filter((s) => s.status !== "paid")
    .reduce((acc, s) => acc + s.net, 0);
  const statsCurrency = salaires[0]?.devise ?? "EUR";

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <SubscriptionLock>
    <main className="flex-1 bg-[#f6f7fb] min-h-screen px-6 py-6 md:px-10">
      <div className="max-w-7xl mx-auto space-y-6">
        <section className="rounded-3xl overflow-hidden bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-slate-200/70">
          <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-8 py-8 md:px-10 md:py-10 text-white">
            <h1 className="text-3xl font-extrabold leading-tight">
              Gestion des Salaires
            </h1>
            <p className="mt-2 text-white/80 text-sm">
              Gérez les salaires et leur statut de paiement
            </p>
          </div>

          <div className="px-6 py-6 md:px-8 md:py-8 space-y-6">
            {status && (
              <div
                className={`rounded-2xl border px-4 py-3 text-sm ${
                  status.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
                }`}
              >
                {status.message}
              </div>
            )}

            {/* Stat cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard
                label="Masse Salariale"
                value={formatCurrency(masseSalariale, statsCurrency)}
                color="text-[#a100ff]"
                icon={
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 6v12M9 9h4.5a1.5 1.5 0 0 1 0 3H9m0 0h4.5a1.5 1.5 0 0 1 0 3H9" />
                  </svg>
                }
              />
              <StatCard
                label="Payés"
                value={formatCurrency(totalPaid, statsCurrency)}
                color="text-emerald-600"
                icon={
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M8 12l3 3 5-5" />
                  </svg>
                }
              />
              <StatCard
                label="En Attente"
                value={formatCurrency(totalPending, statsCurrency)}
                color="text-amber-600"
                icon={
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 3" />
                  </svg>
                }
              />
              <StatCard
                label="Employés"
                value={String(salaires.length)}
                color="text-slate-800"
                icon={
                  <svg
                    className="h-6 w-6 text-slate-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="9" cy="8" r="3" />
                    <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
                    <circle cx="18" cy="8" r="2" />
                    <path d="M21 20c0-2.2-1.3-4-3-4.7" />
                  </svg>
                }
              />
            </div>

            {/* Table card */}
            <div className="rounded-2xl border border-slate-200/70 bg-white shadow-sm overflow-hidden">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-6 py-5 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-800">
                    Liste des Salaires
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Gérez les salaires mensuels des employés
                  </p>
                </div>
                <div className="flex gap-3">
                  <div className="relative">
                    <select
                      value={currency}
                      onChange={(e) =>
                        handleCurrencyChange(e.target.value as CurrencyCode)
                      }
                      title="Changer la devise pour tous les salaires"
                      className="appearance-none inline-flex items-center rounded-2xl border border-slate-200 bg-white px-4 py-2 pr-10 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 outline-none cursor-pointer"
                    >
                      {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((code) => (
                        <option key={code} value={code}>
                          {CURRENCY_CONFIG[code].label}
                        </option>
                      ))}
                    </select>
                    <svg
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                  <button
                    onClick={() => setShowModal(true)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#a100ff] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#a100ff]/25 transition hover:bg-[#8500d4]"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                    Ajouter une prime
                  </button>
                  <button
                    onClick={() => setShowDeductionModal(true)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-[#ef4444] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#ef4444]/25 transition hover:bg-[#dc2626]"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <path d="M5 12h14" />
                    </svg>
                    Ajouter une déduction
                  </button>
                  <button
                    onClick={handleExport}
                    className="inline-flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 3v12m0 0l-4-4m4 4l4-4M3 17v2a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2" />
                    </svg>
                    Exporter
                  </button>
                </div>
              </div>

              {/* Filters */}
              <div className="flex flex-col md:flex-row gap-3 px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                <div className="relative flex-1">
                  <svg
                    className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="M21 21l-4.35-4.35" />
                  </svg>
                  <input
                    type="text"
                    placeholder="Rechercher par nom ou ID..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) =>
                    setFilterStatus(e.target.value as "all" | SalaireStatus)
                  }
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                >
                  <option value="all">Tous les statuts</option>
                  {(Object.keys(STATUS_LABELS) as SalaireStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
                <select
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10"
                >
                  {ALL_MONTHS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Table */}
              {loading ? (
                <div className="px-6 py-10 text-center text-slate-400 text-sm">
                  Chargement des salaires...
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        {[
                          "Employé",
                          "Département",
                          "Période",
                          "Salaire de base",
                          "Primes",
                          "Déductions",
                          "Net à payer",
                          "Statut",
                          "Actions",
                        ].map((col) => (
                          <th
                            key={col}
                            className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-widest whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((s, idx) => (
                        <tr
                          key={s.id}
                          className={`border-b border-slate-100 transition hover:bg-slate-50/60 ${
                            idx === filtered.length - 1 ? "border-b-0" : ""
                          }`}
                        >
                          <td className="px-5 py-4">
                            <div className="font-semibold text-slate-800">
                              {s.nom_complet}
                            </div>
                            <div className="text-xs text-slate-400">
                              {s.employee_id}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-slate-500">
                            {s.dept}
                          </td>
                          <td className="px-5 py-4 text-slate-600 whitespace-nowrap">
                            {s.periode}
                          </td>
                          <td className="px-5 py-4 font-medium text-slate-700 tabular-nums">
                            {formatCurrency(s.salaire_base, s.devise ?? "EUR")}
                          </td>
                          <td className="px-5 py-4 font-semibold text-emerald-600 tabular-nums">
                            +{formatCurrency(s.primes, s.devise ?? "EUR")}
                          </td>
                          <td className="px-5 py-4 font-semibold text-rose-500 tabular-nums">
                            -{formatCurrency(s.deductions, s.devise ?? "EUR")}
                          </td>
                          <td className="px-5 py-4 font-extrabold text-slate-800 tabular-nums">
                            {formatCurrency(s.net, s.devise ?? "EUR")}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge
                              status={s.status}
                              onChange={(ns) => handleStatusChange(s.id, ns)}
                            />
                          </td>
                          <td className="px-5 py-4 flex items-center gap-2">
                            <button
                              onClick={() => handleEdit(s)}
                              title="Modifier"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
                            >
                              <IconEdit />
                            </button>
                            <button
                              onClick={() => handleDelete(s.id)}
                              title="Supprimer"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-500 transition hover:bg-rose-50"
                            >
                              <IconDelete />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filtered.length === 0 && (
                        <tr>
                          <td
                            colSpan={9}
                            className="px-5 py-10 text-center text-slate-400"
                          >
                            Aucun résultat trouvé.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {showModal && (
        <Modal
          onClose={() => setShowModal(false)}
          onSave={handleAdd}
          salaires={salaires}
        />
      )}
      {showDeductionModal && (
        <DeductionModal
          onClose={() => setShowDeductionModal(false)}
          onSave={handleAddDeduction}
          salaires={salaires}
        />
      )}
      {editingSalaire && (
        <EditModal
          salaire={editingSalaire}
          onClose={() => setEditingSalaire(null)}
          onSave={handleUpdate}
        />
      )}
    </main>
    </SubscriptionLock>
  );
}