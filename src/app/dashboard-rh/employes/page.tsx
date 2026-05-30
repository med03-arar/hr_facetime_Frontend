"use client";

import SubscriptionLock from "@/components/subscription/SubscriptionLock";
import { useState, useEffect, useCallback, type CSSProperties } from "react";
import { useApp } from "@/context/AppContext";
import { appendCompanyParam } from "@/lib/companyScope";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const USERS_API_BASE = process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;

type SessionUser = {
  nom_entreprise: string;
  role: string;
};

type ModalState = "add" | "edit" | null;
type ToastType = "success" | "error";

type ToastMessage = {
  msg: string;
  type: ToastType;
};

function extractApiMessage(data: unknown, fallback = "Erreur"): string {
  const genericKeys = new Set(["error", "message", "msg", "detail", "details"]);

  const formatValue = (value: unknown, label?: string): string => {
    if (!value) return "";
    if (typeof value === "string") {
      return label ? `${label}: ${value}` : value;
    }
    if (Array.isArray(value)) {
      const messages = value.map((item) => formatValue(item, label)).filter(Boolean);
      return messages.join("; ");
    }
    if (typeof value === "object") {
      const obj = value as Record<string, unknown>;
      return Object.entries(obj)
        .flatMap(([key, entry]) => {
          const nextLabel = genericKeys.has(key) ? label : label ? `${label}.${key}` : key;
          return [formatValue(entry, nextLabel)];
        })
        .filter(Boolean)
        .join("; ");
    }
    return label ? `${label}: ${String(value)}` : String(value);
  };

  const formatted = formatValue(data).trim();
  return formatted || fallback;
}

type Employee = {
  id: string | number;
  nom_complet?: string;
  email?: string;
cin?: string;
  tel?: string;
  dept?: string;
  role?: string;
  status?: "ACTIVE" | "SUSPENDED" | string;
  contract_type?: string;
  date_embauche?: string;
  nom_entreprise?: string;
  created_at?: string;
  salaire?: string | number;
  poste?: string;
};

type EmployeeForm = {
    work_mode?: "ONSITE" | "TELEWORK" | "HYBRID";
nom_complet: string;
  email: string;
cin: string;
  tel: string;
  dept: string;
  role: string;
  status: string;
  contract_type: string;
  date_embauche: string;
  nom_entreprise: string;
  salaire: string;
  poste: string;
};

type TextFieldConfig = {
  key: keyof EmployeeForm;
  labelKey: string;
  type: string;
};

type SelectFieldConfig = {
  key: keyof EmployeeForm;
  labelKey: string;
  options: string[];
};

// Simule l'utilisateur connecté (à remplacer par ton auth context/localStorage)
const getCurrentUser = (): SessionUser => {
  // À adapter selon ton système d'auth (JWT, localStorage, context...)
  const storedCurrentUser = localStorage.getItem("current_user");
  const storedUser = localStorage.getItem("user");

  try {
    const currentUserData = storedCurrentUser
      ? (JSON.parse(storedCurrentUser) as Partial<SessionUser>)
      : null;
    const userData = storedUser ? (JSON.parse(storedUser) as Partial<SessionUser>) : null;

    return {
      nom_entreprise: currentUserData?.nom_entreprise ?? userData?.nom_entreprise ?? "",
      role: currentUserData?.role ?? userData?.role ?? "RH",
    };
  } catch {
    return { nom_entreprise: "", role: "RH" };
  }
};

const DEPARTMENTS = ["Engineering", "Sales", "Marketing", "Operations", "HR", "Finance", "Legal"];
const CONTRACT_TYPES = ["CDI", "CDD", "Stage", "Freelance", "Alternance"];
const ROLES = ["EMPLOYEE", "RH", "ADMIN"];

const TEXT_FIELDS: TextFieldConfig[] = [
  { key: "nom_complet", labelKey: "rh.employees.field.full_name", type: "text" },
  { key: "email", labelKey: "rh.employees.field.email", type: "email" },
{ key: "cin", labelKey: "rh.employees.field.cin", type: "text" },
  { key: "tel", labelKey: "rh.employees.field.phone", type: "text" },
  { key: "date_embauche", labelKey: "rh.employees.field.hire_date", type: "date" },
  { key: "poste", labelKey: "rh.employees.field.position", type: "text" },
  { key: "salaire", labelKey: "rh.employees.field.salary", type: "number" },
];

const SELECT_FIELDS: SelectFieldConfig[] = [
  { key: "dept", labelKey: "rh.employees.field.department", options: DEPARTMENTS },
  { key: "contract_type", labelKey: "rh.employees.field.contract_type", options: CONTRACT_TYPES },
  { key: "work_mode", labelKey: "rh.employees.field.work_mode", options: ["ONSITE", "TELEWORK", "HYBRID"] },
];

const initForm: EmployeeForm = {
  nom_complet: "", email: "", cin: "", tel: "",
  dept: "", role: "EMPLOYEE", status: "ACTIVE",
  contract_type: "",
  work_mode: "ONSITE",
  date_embauche: "", nom_entreprise: "",
  salaire: "", poste: ""
};

export default function EmployeeManagement() {
  const { t, lang } = useApp();
  const currentUser = getCurrentUser();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filtered, setFiltered] = useState<Employee[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null); // null | "add" | "edit"
  const [selected, setSelected] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeForm>(initForm);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<Employee | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const showToast = (msg: string, type: ToastType = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        nom_entreprise: currentUser.nom_entreprise,
        role: "EMPLOYEE",
      });
      const res = await fetch(`${USERS_API_BASE}/?${params.toString()}`);
      if (!res.ok) throw new Error(t("rh.employees.error.server"));
      const data: Employee[] = await res.json();
      // Garde-fou front: n'afficher que les employes de la meme societe.
      const companyEmployees = data.filter(
        (u: Employee) =>
          u.nom_entreprise === currentUser.nom_entreprise &&
          (u.role ?? "").toUpperCase() === "EMPLOYEE"
      );
      setEmployees(companyEmployees);
      setFiltered(companyEmployees);
    } catch (e) {
      const message = e instanceof Error ? e.message : t("rh.employees.error.unexpected");
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [currentUser.nom_entreprise]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      employees.filter(
        (e: Employee) =>
          e.nom_complet?.toLowerCase().includes(q) ||
          e.email?.toLowerCase().includes(q) ||
          e.dept?.toLowerCase().includes(q) ||
          e.role?.toLowerCase().includes(q)
      )
    );
  }, [search, employees]);

  const openAdd = () => {
    setForm({ ...initForm, nom_entreprise: currentUser.nom_entreprise });
    setFormError(null);
    setModal("add");
  };

  const openEdit = (emp: Employee) => {
    setSelected(emp);
    setFormError(null);
    setForm({
      nom_complet: emp.nom_complet || "",
      email: emp.email || "",
      cin: emp.cin || "",
      tel: emp.tel || "",
      dept: emp.dept || "",
      role: emp.role || "EMPLOYEE",
      status: emp.status || "ACTIVE",
      contract_type: emp.contract_type || "",
      date_embauche: emp.date_embauche || "",
      nom_entreprise: emp.nom_entreprise || currentUser.nom_entreprise,
      salaire: emp.salaire ? String(emp.salaire) : "",
      poste: emp.poste || "",
    });
    setModal("edit");
  };

  const handleSave = async () => {
    setSaving(true);
    setFormError(null);
    try {
      const payload = { ...form };
      if (modal === "edit" && !selected) {
        throw new Error(t("rh.employees.error.no_selected"));
      }

      const url = modal === "add" ? USERS_API_BASE + "/" : `${USERS_API_BASE}/${selected!.id}`;
      const method = modal === "add" ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const rawResponse = await res.text();
      let result: unknown = null;
      if (rawResponse) {
        try {
          result = JSON.parse(rawResponse);
        } catch {
          result = rawResponse;
        }
      }
      if (!res.ok) {
        throw new Error(extractApiMessage(result, t("rh.employees.error.save")));
      }
      const resultData = result && typeof result === "object" ? (result as Record<string, unknown>) : {};
      const addMessage = resultData.email_sent
        ? `${t("rh.employees.toast.added")} — invitation envoyée par email.`
        : resultData.activation_link
          ? `${t("rh.employees.toast.added")} — lien d’activation généré.`
          : t("rh.employees.toast.added");
      showToast(modal === "add" ? addMessage : t("rh.employees.toast.updated"));
      setModal(null);
      fetchEmployees();
    } catch (e) {
      const message = e instanceof Error ? e.message : t("rh.employees.error.unexpected");
      setFormError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: Employee["id"]) => {
    try {
      const res = await fetch(`${USERS_API_BASE}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(t("rh.employees.error.delete"));
      showToast(t("rh.employees.toast.deleted"));
      setDeleteConfirm(null);
      fetchEmployees();
    } catch (e) {
      const message = e instanceof Error ? e.message : t("rh.employees.error.unexpected");
      showToast(message, "error");
    }
  };

  const stats = {
    total: employees.length,
    active: employees.filter((e: Employee) => e.status === "ACTIVE").length,
depts: Array.from(
  new Set(
    employees
      .map((e: Employee) => e.dept)
      .filter((dept): dept is string => Boolean(dept))
  )
).length,    newMonth: employees.filter((e: Employee) => {
      if (!e.created_at) return false;
      const d = new Date(e.created_at);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length,
  };

  const initials = (name?: string) =>
    name ? name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) : "??";

  const avatarColor = (name?: string) => {
    const colors = ["#4F7FFF", "#7C3AED", "#059669", "#DC2626", "#D97706", "#0891B2", "#BE185D"];
    let h = 0;
    for (let c of (name || "")) h = (h * 31 + c.charCodeAt(0)) % colors.length;
    return colors[h];
  };

  const IconSearch = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="7" />
      <line x1="20" y1="20" x2="16.65" y2="16.65" />
    </svg>
  );

  const IconEdit = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );

  const IconDelete = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );

  const IconMail = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );

  const IconPhone = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.34 1.77.65 2.61a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.47-1.22a2 2 0 0 1 2.11-.45c.84.31 1.71.53 2.61.65A2 2 0 0 1 22 16.92Z" />
    </svg>
  );

  const fmtDate = (d?: string) => {
    if (!d) return "—";
    const dt = new Date(d);
    const locale = lang === "ar" ? "ar" : lang === "en" ? "en-GB" : "fr-FR";
    return dt.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
  };

  return (
    <div style={styles.page}>
      {/* TOAST */}
      {toast && (
        <div style={{ ...styles.toast, background: toast.type === "error" ? "#ef4444" : "#10b981" }}>
          {toast.msg}
        </div>
      )}

      {/* HEADER */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>{t("rh.employees.title")}</h1>
          <p style={styles.subtitle}>
            {currentUser.nom_entreprise} — {t("rh.employees.subtitle")}
          </p>
        </div>
        <button style={styles.btnPrimary} onClick={openAdd}>+ {t("rh.employees.add")}</button>
      </div>

      {/* STATS */}
      <div style={styles.statsGrid}>
        {[
          { label: t("rh.employees.stats.total"), value: stats.total, color: "#1e293b" },
          { label: t("rh.employees.stats.active"), value: stats.active, color: "#10b981" },
          { label: t("rh.employees.stats.departments"), value: stats.depts, color: "#3b82f6" },
          { label: t("rh.employees.stats.new_month"), value: stats.newMonth, color: "#8b5cf6" },
        ].map((s) => (
          <div key={s.label} style={styles.statCard}>
            <span style={styles.statLabel}>{s.label}</span>
            <span style={{ ...styles.statValue, color: s.color }}>{s.value}</span>
          </div>
        ))}
      </div>

      {/* TABLE SECTION */}
      <div style={styles.tableCard}>
        <div style={styles.tableHeader}>
          <div>
            <p style={styles.tableTitle}>{t("rh.employees.table.title")}</p>
            <p style={styles.tableSubtitle}>
              {t("rh.employees.table.subtitle")} — {currentUser.nom_entreprise}
            </p>
          </div>
          <div style={styles.searchWrap}>
            <span style={styles.searchIcon}><IconSearch /></span>
            <input
              style={styles.search}
              placeholder={t("rh.employees.search")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div style={styles.center}>{t("rh.employees.loading")}</div>
        ) : error ? (
          <div style={{ ...styles.center, color: "#ef4444" }}>⚠ {error}</div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                {[
                  t("rh.employees.table.employee"),
                  t("rh.employees.table.contact"),
                  t("rh.employees.table.department"),
                  t("rh.employees.table.position"),
                  t("rh.employees.table.salary"),
                  t("rh.employees.table.join_date"),
                  t("rh.employees.table.status"),
                  t("rh.employees.table.actions"),
                ].map((h) => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={styles.empty}>{t("rh.employees.empty")}</td>
                </tr>
              ) : (
                filtered.map((emp: Employee) => (
                  <tr key={emp.id} style={styles.tr}>
                    <td style={styles.td}>
                      <div style={styles.empCell}>
                        <div style={{ ...styles.avatar, background: avatarColor(emp.nom_complet) }}>
                          {initials(emp.nom_complet)}
                        </div>
                        <span style={styles.empName}>{emp.nom_complet}</span>
                      </div>
                    </td>
                    <td style={styles.td}>
                      <div style={{ fontSize: 13, color: "#475569" }}>
                        <div style={styles.contactLine}>
                          <span style={styles.contactIcon}><IconMail /></span>
                          <span>{emp.email}</span>
                        </div>
                        {emp.tel && (
                          <div style={{ ...styles.contactLine, marginTop: 2 }}>
                            <span style={styles.contactIcon}><IconPhone /></span>
                            <span>{emp.tel}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.deptBadge}>{emp.dept || "—"}</span>
                    </td>
                    <td style={styles.td}>
                      <span style={{ fontSize: 13, color: "#334155" }}>{emp.poste || "—"}</span>
                    </td>
                    <td style={styles.td}>
                      <span style={{ fontSize: 13, color: "#334155", fontWeight: 500 }}>{emp.salaire ? `${emp.salaire}€` : "—"}</span>
                    </td>
                    <td style={{ ...styles.td, color: "#64748b", fontSize: 13 }}>
                      {fmtDate(emp.date_embauche)}
                    </td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.statusBadge,
                        background: emp.status === "ACTIVE" ? "#1e293b" : "#f1f5f9",
                        color: emp.status === "ACTIVE" ? "#fff" : "#94a3b8",
                      }}>
                        {emp.status === "ACTIVE" ? t("rh.employees.status.active") : t("rh.employees.status.inactive")}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <div style={styles.actions}>
                        <button style={styles.btnEdit} onClick={() => openEdit(emp)} title={t("rh.employees.action.edit")}>
                          <IconEdit />
                        </button>
                        <button style={styles.btnDel} onClick={() => setDeleteConfirm(emp)} title={t("rh.employees.action.delete")}>
                          <IconDelete />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* MODAL ADD/EDIT */}
      {modal && (
        <div style={styles.overlay} onClick={() => setModal(null)}>
          <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h2 style={styles.modalTitle}>
                {modal === "add" ? `➕ ${t("rh.employees.modal.add_title")}` : `✏ ${t("rh.employees.modal.edit_title")}`}
              </h2>
              <button style={styles.closeBtn} onClick={() => setModal(null)}>✕</button>
            </div>

            <div style={styles.formGrid}>
              {formError && <div style={styles.formError}>{formError}</div>}

              {TEXT_FIELDS.map(({ key, labelKey, type }) => (
                <div key={key} style={styles.formGroup}>
                  <label style={styles.label}>{t(labelKey)}</label>
                  <input
                    style={styles.input}
                    type={type}
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    placeholder={t(labelKey)}
                  />
                </div>
              ))}

              {SELECT_FIELDS.map(({ key, labelKey, options }) => (
                <div key={key} style={styles.formGroup}>
                  <label style={styles.label}>{t(labelKey)}</label>
                  <select
                    style={styles.input}
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  >
                    <option value="">— {t("rh.employees.field.select")} —</option>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>

                </div>
              ))}

              <div style={{ ...styles.formGroup, gridColumn: "1 / -1" }}>
                <label style={styles.label}>{t("rh.employees.field.company")}</label>
                <input
                  style={{ ...styles.input, background: "#f8fafc", color: "#94a3b8" }}
                  type="text"
                  value={form.nom_entreprise}
                  disabled
                />
                <span style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                  {t("rh.employees.field.company_hint")}
                </span>
              </div>
            </div>

            <div style={styles.modalFooter}>
              <button style={styles.btnSecondary} onClick={() => setModal(null)}>{t("rh.employees.modal.cancel")}</button>
              <button style={styles.btnPrimary} onClick={handleSave} disabled={saving}>
                {saving ? t("rh.employees.modal.saving") : modal === "add" ? t("rh.employees.modal.save_add") : t("rh.employees.modal.save_edit")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteConfirm && (
        <div style={styles.overlay} onClick={() => setDeleteConfirm(null)}>
          <div style={{ ...styles.modal, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ ...styles.modalTitle, marginBottom: 12 }}>{t("rh.employees.delete.title")}</h2>
            <p style={{ color: "#475569", marginBottom: 24 }}>
              {t("rh.employees.delete.message_prefix")} <strong>{deleteConfirm.nom_complet}</strong> ? {t("rh.employees.delete.message_suffix")}
            </p>
            <div style={styles.modalFooter}>
              <button style={styles.btnSecondary} onClick={() => setDeleteConfirm(null)}>{t("rh.employees.modal.cancel")}</button>
              <button
                style={{ ...styles.btnPrimary, background: "#ef4444" }}
                onClick={() => handleDelete(deleteConfirm.id)}
              >
                {t("rh.employees.action.delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "#f8fafc",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    padding: "32px 40px",
    position: "relative",
  },
  toast: {
    position: "fixed", top: 20, right: 20, zIndex: 9999,
    padding: "12px 20px", borderRadius: 10, color: "#fff",
    fontWeight: 600, fontSize: 14, boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
  },
  header: {
    display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28,
  },
  title: { fontSize: 28, fontWeight: 700, color: "#0f172a", margin: 0 },
  subtitle: { fontSize: 14, color: "#64748b", marginTop: 4 },
  btnPrimary: {
    background: "#0f172a", color: "#fff", border: "none",
    padding: "10px 20px", borderRadius: 10, fontSize: 14, fontWeight: 600,
    cursor: "pointer", transition: "opacity .2s",
  },
  btnSecondary: {
    background: "#f1f5f9", color: "#334155", border: "none",
    padding: "10px 20px", borderRadius: 10, fontSize: 14, fontWeight: 600,
    cursor: "pointer",
  },
  statsGrid: {
    display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 20, marginBottom: 28,
  },
  statCard: {
    background: "#fff", borderRadius: 14, padding: "20px 24px",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06)", display: "flex",
    flexDirection: "column", gap: 10,
  },
  statLabel: { fontSize: 13, color: "#64748b", fontWeight: 500 },
  statValue: { fontSize: 36, fontWeight: 700 },
  tableCard: {
    background: "#fff", borderRadius: 16, boxShadow: "0 1px 4px rgba(0,0,0,0.07)",
    overflow: "hidden",
  },
  tableHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "20px 28px", borderBottom: "1px solid #f1f5f9",
  },
  tableTitle: { fontWeight: 700, fontSize: 15, color: "#0f172a", margin: 0 },
  tableSubtitle: { fontSize: 13, color: "#94a3b8", margin: "4px 0 0" },
  searchWrap: { position: "relative", width: 240 },
  searchIcon: {
    position: "absolute",
    left: 12,
    top: "50%",
    transform: "translateY(-50%)",
    color: "#94a3b8",
    pointerEvents: "none",
    display: "flex",
    alignItems: "center",
  },
  search: {
    border: "1px solid #e2e8f0", borderRadius: 10, padding: "9px 16px 9px 38px",
    fontSize: 14, color: "#334155", outline: "none", width: 240, background: "#f8fafc",
  },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    padding: "12px 20px", textAlign: "left", fontSize: 12,
    fontWeight: 600, color: "#94a3b8", textTransform: "uppercase",
    letterSpacing: "0.05em", borderBottom: "1px solid #f1f5f9",
  },
  tr: { borderBottom: "1px solid #f8fafc", transition: "background .15s" },
  td: { padding: "14px 20px", verticalAlign: "middle" },
  empCell: { display: "flex", alignItems: "center", gap: 12 },
  avatar: {
    width: 36, height: 36, borderRadius: "50%", display: "flex",
    alignItems: "center", justifyContent: "center",
    fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0,
  },
  empName: { fontWeight: 600, fontSize: 14, color: "#0f172a" },
  contactLine: { display: "flex", alignItems: "center", gap: 6 },
  contactIcon: { display: "inline-flex", color: "#94a3b8" },
  deptBadge: {
    background: "#f1f5f9", color: "#475569", borderRadius: 8,
    padding: "4px 10px", fontSize: 12, fontWeight: 500,
  },
  statusBadge: {
    borderRadius: 20, padding: "4px 12px", fontSize: 12, fontWeight: 600,
  },
  actions: { display: "flex", gap: 8 },
  btnEdit: {
    background: "none", border: "1px solid #e2e8f0", borderRadius: 8,
    padding: "6px 10px", cursor: "pointer", fontSize: 14, color: "#475569",
  },
  btnDel: {
    background: "none", border: "1px solid #fecaca", borderRadius: 8,
    padding: "6px 10px", cursor: "pointer", fontSize: 14, color: "#ef4444",
  },
  center: { textAlign: "center", padding: "40px", color: "#94a3b8", fontSize: 14 },
  empty: { textAlign: "center", padding: "32px", color: "#94a3b8", fontSize: 14 },
  overlay: {
    position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)",
    display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
  },
  modal: {
    background: "#fff", borderRadius: 18, padding: "28px 32px",
    maxWidth: 680, width: "90%", maxHeight: "90vh", overflowY: "auto",
    boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
  },
  modalHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  modalTitle: { fontSize: 18, fontWeight: 700, color: "#0f172a", margin: 0 },
  closeBtn: {
    background: "#f1f5f9", border: "none", borderRadius: 8,
    width: 32, height: 32, cursor: "pointer", fontSize: 16, color: "#64748b",
  },
  formGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
  formError: {
    gridColumn: "1 / -1",
    background: "#fef2f2",
    color: "#b91c1c",
    border: "1px solid #fecaca",
    borderRadius: 10,
    padding: "10px 12px",
    fontSize: 13,
    fontWeight: 600,
  },
  formGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 12, fontWeight: 600, color: "#475569" },
  input: {
    border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 14px",
    fontSize: 14, color: "#0f172a", outline: "none", background: "#fff",
  },
  modalFooter: { display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 28 },
};