"use client";

import { useState, useEffect, useCallback, type CSSProperties } from "react";
import { useApp } from "@/context/AppContext";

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

type Employee = {
  id: string | number;
  nom_complet?: string;
  email?: string;
  password?: string;
  cin?: string;
  tel?: string;
  dept?: string;
  role?: string;
  status?: "ACTIVE" | "SUSPENDED" | string;
  contract_type?: string;
  date_embauche?: string;
  nom_entreprise?: string;
  poste?: string;
  work_mode?: string;
  created_at?: string;
};

type EmployeeForm = {
  nom_complet: string;
  email: string;
  password?: string;
  cin: string;
  tel: string;
  dept: string;
  role: string;
  status: string;
  contract_type: string;
  poste?: string;
  work_mode?: string;
  date_embauche: string;
  nom_entreprise: string;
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

const getAuthHeaders = (withJson = false): Record<string, string> => {
  const token = localStorage.getItem("access_token");
  const headers: Record<string, string> = {};
  if (withJson) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

const DEPARTMENTS = ["Engineering", "Sales", "Marketing", "Operations", "HR", "Finance", "Legal"];
const CONTRACT_TYPES = ["CDI", "CDD", "Stage", "Freelance", "Alternance"];
const ROLES = ["RH"];

const TEXT_FIELDS: TextFieldConfig[] = [
  { key: "nom_complet", labelKey: "rh.employees.field.full_name", type: "text" },
  { key: "email", labelKey: "rh.employees.field.email", type: "email" },
  { key: "password", labelKey: "rh.employees.field.password", type: "password" },
  { key: "cin", labelKey: "rh.employees.field.cin", type: "text" },
  { key: "tel", labelKey: "rh.employees.field.phone", type: "text" },
  { key: "poste", labelKey: "rh.employees.field.position", type: "text" },
  { key: "date_embauche", labelKey: "rh.employees.field.hire_date", type: "date" },
  { key: "nom_entreprise", labelKey: "rh.employees.field.company", type: "text" },
];

// For add modal hide poste and hire date (hire date is set automatically)
const ADD_TEXT_FIELDS: TextFieldConfig[] = TEXT_FIELDS.filter(
  ({ key }) => key !== "date_embauche" && key !== "poste"
);

const EDIT_TEXT_FIELDS: TextFieldConfig[] = TEXT_FIELDS.filter(
  ({ key }) => key !== "date_embauche" && key !== "poste"
);

const SELECT_FIELDS: SelectFieldConfig[] = [
  { key: "dept", labelKey: "rh.employees.field.department", options: DEPARTMENTS },
  { key: "contract_type", labelKey: "rh.employees.field.contract_type", options: CONTRACT_TYPES },
  { key: "work_mode", labelKey: "rh.employees.field.work_mode", options: ["ONSITE", "REMOTE", "HYBRID"] },
  { key: "role", labelKey: "rh.employees.field.role", options: ROLES },
  { key: "status", labelKey: "rh.employees.field.status", options: ["ACTIVE", "SUSPENDED"] },
];

// For add modal we remove select fields per request (show nothing)
const ADD_SELECT_FIELDS: SelectFieldConfig[] = [];

// For edit keep only status (remove dept, contract_type, work_mode, role)
const EDIT_SELECT_FIELDS: SelectFieldConfig[] = SELECT_FIELDS.filter(({ key }) => key === "status");

const initForm: EmployeeForm = {
  nom_complet: "", email: "", password: "", cin: "", tel: "",
  dept: "", role: "RH", status: "ACTIVE",
  contract_type: "", date_embauche: "", nom_entreprise: "",
  poste: "", work_mode: "ONSITE",
};

export default function EmployeeManagement() {
  const { t, lang } = useApp();
  const tableAlign: "left" | "right" = lang === "ar" ? "right" : "left";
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
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof EmployeeForm, string>>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<Employee | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (msg: string, type: ToastType = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const normalizedRole = (currentUser.role ?? "").toUpperCase();
      const shouldFilterByCompany = normalizedRole !== "ADMIN" && !!currentUser.nom_entreprise;
      const params = new URLSearchParams({ role: "RH" });
      if (shouldFilterByCompany) {
        params.set("nom_entreprise", currentUser.nom_entreprise);
      }

      const res = await fetch(`${USERS_API_BASE}/?${params.toString()}`, {
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error(t("rh.employees.error.server"));
      const raw = await res.json();
      const data: Employee[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.results)
          ? raw.results
          : Array.isArray(raw?.items)
            ? raw.items
            : [];

      const companyEmployees = data.filter(
        (u: Employee) =>
          (!shouldFilterByCompany || u.nom_entreprise === currentUser.nom_entreprise) &&
          (u.role ?? "").toUpperCase() === "RH"
      );
      setEmployees(companyEmployees);
      setFiltered(companyEmployees);
    } catch (e) {
      const message = e instanceof Error ? e.message : t("rh.employees.error.unexpected");
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [currentUser.nom_entreprise, currentUser.role, t]);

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
    setModal("add");
  };

  const openEdit = (emp: Employee) => {
    setSelected(emp);
    setForm({
      nom_complet: emp.nom_complet || "",
      email: emp.email || "",
      password: "",
      cin: emp.cin || "",
      tel: emp.tel || "",
      role: emp.role || "RH",
      status: emp.status || "ACTIVE",
      dept: emp.dept || "",
      contract_type: emp.contract_type || "",
      date_embauche: emp.date_embauche || "",
      nom_entreprise: emp.nom_entreprise || currentUser.nom_entreprise,
      poste: emp.poste || "",
      work_mode: emp.work_mode || "ONSITE",
    });
    setModal("edit");
  };

  const handleSave = async () => {
    // client-side validation
    const errors = validateForm(form, modal);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      showToast(Object.values(errors)[0] as string, "error");
      return;
    }

    setSaving(true);
    try {
      const payload: any = { ...form };
      if (!payload.password) delete payload.password;

      if (modal === "add") {
        // Per request: remove Dept, Contract Type, Work Mode, Poste and send nulls
        payload.dept = null;
        payload.contract_type = null;
        payload.poste = null;
        payload.work_mode = null;
        payload.date_embauche = new Date().toISOString().slice(0, 10);
        payload.role = "RH";
        payload.nom_entreprise = currentUser.nom_entreprise || payload.nom_entreprise;
      }

      if (modal === "edit" && !selected) {
        throw new Error(t("rh.employees.error.no_selected"));
      }

      const url = modal === "add" ? USERS_API_BASE + "/" : `${USERS_API_BASE}/${selected!.id}`;
      const method = modal === "add" ? "POST" : "PUT";

      console.debug("Employee payload:", payload);
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let d: any = null;
        try { d = await res.json(); } catch { try { d = await res.text(); } catch { d = null; } }
        console.error("User save response (error):", d, "status:", res.status);

        // If API returns field-level validation errors in `errors` object, display inline
        if (d && typeof d === "object") {
          if (d.errors && typeof d.errors === "object") {
            // map server errors to our formErrors (keys should match form keys)
            setFormErrors(d.errors);
            const firstErr = Object.values(d.errors)[0];
            throw new Error(typeof firstErr === "string" ? firstErr : JSON.stringify(firstErr));
          }

          // Some APIs return a `details` array for validation errors (e.g. [{ path, message }, ...])
          if (Array.isArray(d.details) && d.details.length > 0) {
            console.debug("Validation details from server:", d.details);
            const errs: Partial<Record<keyof EmployeeForm, string>> = {};

            // synonyms mapping from server field names to our form keys
            const synonyms: Record<string, keyof EmployeeForm> = {
              phone: "tel",
              telephone: "tel",
              tel: "tel",
              mobile: "tel",
              company: "nom_entreprise",
              entreprise: "nom_entreprise",
              nom_entreprise: "nom_entreprise",
              name: "nom_complet",
              full_name: "nom_complet",
              nom_complet: "nom_complet",
              email: "email",
              cin: "cin",
              id_card: "cin",
              contract_type: "contract_type",
              role: "role",
              status: "status",
              password: "password",
              date_embauche: "date_embauche",
            };

            for (const item of d.details) {
              const rawKey = item?.path || item?.field || item?.property || item?.key || item?.location || item?.name;
              const msg = item?.message || item?.msg || item?.error || JSON.stringify(item);
              if (!rawKey || typeof rawKey !== "string") continue;

              // normalize and extract candidate key
              const cleaned = rawKey.replace(/^\//, "").split(/[\.\[]/)[0].toLowerCase();

              // direct match
              if (cleaned in form) {
                errs[cleaned as keyof EmployeeForm] = msg;
                continue;
              }

              // synonyms
              if (cleaned in synonyms) {
                errs[synonyms[cleaned]] = msg;
                continue;
              }

              // try to find a synonym that contains the cleaned token
              const found = Object.entries(synonyms).find(([k]) => cleaned.includes(k));
              if (found) {
                errs[found[1]] = msg;
                continue;
              }
            }

            console.debug("Mapped form errors:", errs);
            if (Object.keys(errs).length > 0) {
              setFormErrors(errs);
              const firstErr = Object.values(errs)[0];
              throw new Error(typeof firstErr === "string" ? firstErr : JSON.stringify(firstErr));
            }
          }
        }

        const errMsg = typeof d === "string" ? d : d?.error || d?.message || t("rh.employees.error.save");
        throw new Error(errMsg || t("rh.employees.error.save"));
      }
      showToast(modal === "add" ? "Rh Ajoute avec succés " : t("rh.employees.toast.updated"));
      setModal(null);
      setFormErrors({});
      fetchEmployees();
    } catch (e) {
      const message = e instanceof Error ? e.message : t("rh.employees.error.unexpected");
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  };

  function validateForm(values: EmployeeForm, mode: ModalState) {
    const errs: Partial<Record<keyof EmployeeForm, string>> = {};
    if (!values.nom_complet || values.nom_complet.trim().length < 3) errs.nom_complet = t("rh.employees.validation.name_required");
    if (!values.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errs.email = t("rh.employees.validation.email_invalid");
    // For add mode, password is optional client-side (will be generated if API needs it)
    if (mode === "add") {
      if (values.password && values.password.length > 0 && values.password.length < 6) errs.password = t("rh.employees.validation.password_required");
    }
    // NOTE: dept/contract_type/poste/work_mode are removed from add modal per request; backend may accept nulls
    if (!values.cin || !/^[0-9]+$/.test(values.cin.trim())) errs.cin = t("rh.employees.validation.cin_required");
    if (!values.tel || !/^[0-9+()\-\s]{6,}$/.test(values.tel)) errs.tel = t("rh.employees.validation.phone_invalid");
    if (!values.nom_entreprise || values.nom_entreprise.trim().length === 0) errs.nom_entreprise = t("rh.employees.validation.company_required");
    // status must be set
    if (!values.status) errs.status = t("rh.employees.validation.status_required");
    return errs;
  }

  function generatePassword(len = 8) {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%&*";
    let out = "";
    for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  const handleDelete = async (id: Employee["id"]) => {
    try {
      const res = await fetch(`${USERS_API_BASE}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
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
    inactive: employees.filter((e: Employee) => e.status !== "ACTIVE").length,
    newMonth: employees.filter((e: Employee) => {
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

  const IconTotalRh = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
      <circle cx="9" cy="7" r="4" />
      <path d="M3 21v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1" />
      <circle cx="18" cy="8" r="2.5" />
    </svg>
  );

  const IconActiveRh = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2">
      <circle cx="8" cy="8" r="4" />
      <path d="M2 21v-1a5 5 0 0 1 5-5h2" />
      <path d="m15 12 2 2 4-4" />
    </svg>
  );

  const IconInactiveRh = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2">
      <path d="M12 3 5 6v6c0 5 3.5 8 7 9 3.5-1 7-4 7-9V6l-7-3Z" />
    </svg>
  );

  const IconNewRh = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#9333ea" strokeWidth="2">
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M12 7v13M3 11h18M8 7V4h8v3" />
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
          <h1 style={styles.title}>{t("admin.users.title")}</h1>
          <p style={styles.subtitle}>{t("admin.users.subtitle")}</p>
        </div>
      </div>

      {/* STATS */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>{t("admin.users.stats.total")}</span>
          <span style={styles.statValue}><IconTotalRh />{stats.total}</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>{t("admin.users.stats.active")}</span>
          <span style={styles.statValue}><IconActiveRh />{stats.active}</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>{t("admin.users.stats.inactive")}</span>
          <span style={styles.statValue}><IconInactiveRh />{stats.inactive}</span>
        </div>
        <div style={styles.statCard}>
          <span style={styles.statLabel}>{t("admin.users.stats.new_month")}</span>
          <span style={styles.statValue}><IconNewRh />{stats.newMonth}</span>
        </div>
      </div>

      {/* TABLE SECTION */}
      <div style={styles.tableCard}>
        <div style={styles.tableHeader}>
          <div>
            <p style={styles.tableTitle}>{t("admin.users.table.title")}</p>
            <p style={styles.tableSubtitle}>{t("admin.users.table.subtitle")}</p>
          </div>
          <button style={styles.btnAdd} onClick={openAdd}>+ {t("admin.users.add")}</button>
        </div>

        <div style={styles.searchWrap}>
          <span style={styles.searchIcon}><IconSearch /></span>
          <input
            style={styles.search}
            placeholder={t("admin.users.search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div style={styles.center}>{t("admin.users.loading")}</div>
        ) : error ? (
          <div style={{ ...styles.center, color: "#ef4444" }}>⚠ {error}</div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                {[
                  { label: t("admin.users.table.user"), width: "26%", align: tableAlign },
                  { label: t("admin.users.table.company"), width: "16%", align: tableAlign },
                  { label: t("admin.users.table.phone"), width: "14%", align: tableAlign },
                  { label: "CIN", width: "12%", align: tableAlign },
                  { label: t("admin.users.table.status"), width: "12%", align: tableAlign },
                  { label: t("admin.users.table.created_at"), width: "14%", align: tableAlign },
                  { label: t("admin.users.table.actions"), width: "6%", align: tableAlign },
                ].map((column) => (
                  <th key={column.label} style={{ ...styles.th, width: column.width, textAlign: column.align }}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={styles.empty}>{t("admin.users.empty")}</td>
                </tr>
              ) : (
                filtered.map((emp: Employee) => (
                  <tr key={emp.id} style={styles.tr}>
                    <td style={{ ...styles.td, textAlign: tableAlign }}>
                      <div style={styles.empCell}>
                        <div style={{ ...styles.avatar, background: avatarColor(emp.nom_complet) }}>
                          {initials(emp.nom_complet)}
                        </div>
                        <div>
                          <span style={styles.empName}>{emp.nom_complet}</span>
                          <div style={styles.empSub}>{emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ ...styles.td, textAlign: tableAlign }}>
                      <span style={styles.deptBadge}>{emp.nom_entreprise || "—"}</span>
                    </td>
                    <td style={{ ...styles.td, textAlign: tableAlign }}>
                      <span style={styles.deptBadge}>{emp.tel || "—"}</span>
                    </td>
                    <td style={{ ...styles.td, textAlign: tableAlign }}>
                      <span style={styles.deptBadge}>{emp.cin || "—"}</span>
                    </td>
                    <td style={{ ...styles.td, textAlign: tableAlign }}>
                      <span
                        style={{
                          ...styles.statusPill,
                          ...(emp.status === "ACTIVE" ? styles.statusActivePill : styles.statusInactivePill),
                        }}
                      >
                        {emp.status === "ACTIVE" ? t("admin.users.status.active") : t("admin.users.status.inactive")}
                      </span>
                    </td>
                    <td style={{ ...styles.td, color: "#64748b", fontSize: 13, textAlign: tableAlign }}>
                      {fmtDate(emp.created_at || emp.date_embauche)}
                    </td>
                    <td style={{ ...styles.td, textAlign: tableAlign }}>
                      <div style={styles.actions}>
                        <button style={styles.btnEdit} onClick={() => openEdit(emp)} title={t("admin.users.action.edit")} aria-label={t("admin.users.action.edit") }>
                          <IconEdit />
                        </button>
                        <button style={styles.btnDel} onClick={() => setDeleteConfirm(emp)} title={t("admin.users.action.delete")} aria-label={t("admin.users.action.delete") }>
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
                {modal === "add" ? `➕ ${t("admin.users.modal.add_title")}` : t("admin.users.modal.edit_title")}
              </h2>
              <button style={styles.closeBtn} onClick={() => setModal(null)}>✕</button>
            </div>

            <div style={styles.formGrid}>
              {(modal === "add" ? ADD_TEXT_FIELDS : EDIT_TEXT_FIELDS).map(({ key, labelKey, type }) => (
                <div key={key} style={styles.formGroup}>
                  <label style={styles.label}>{t(labelKey)}</label>
                  <input
                    style={styles.input}
                    type={type}
                    inputMode={key === "cin" ? "numeric" : undefined}
                    pattern={key === "cin" ? "[0-9]*" : undefined}
                    value={form[key] ?? ""}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    placeholder={
                      key === "password"
                        ? modal === "add"
                          ? t("admin.users.field.password_add")
                          : t("admin.users.field.password_edit")
                        : t(labelKey)
                    }
                  />
                  {formErrors[key] && <div style={styles.formError}>{formErrors[key]}</div>}
                </div>
              ))}

              {(modal === "add" ? ADD_SELECT_FIELDS : EDIT_SELECT_FIELDS).map(({ key, labelKey, options }) => (
                <div key={key} style={styles.formGroup}>
                  <label style={styles.label}>{t(labelKey)}</label>
                  <select
                    style={styles.input}
                    value={form[key] ?? ""}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  >
                    <option value="">— {t("admin.users.field.select")} —</option>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                  {formErrors[key] && <div style={styles.formError}>{formErrors[key]}</div>}
                </div>
              ))}

            </div>

            <div style={styles.modalFooter}>
              <button style={styles.btnSecondary} onClick={() => setModal(null)}>{t("admin.users.modal.cancel")}</button>
              <button style={styles.btnPrimary} onClick={handleSave} disabled={saving}>
                {saving ? t("admin.users.modal.saving") : modal === "add" ? t("admin.users.modal.save_add") : t("admin.users.modal.save_edit")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM */}
      {deleteConfirm && (
        <div style={styles.overlay} onClick={() => setDeleteConfirm(null)}>
          <div style={{ ...styles.modal, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ ...styles.modalTitle, marginBottom: 12 }}>{t("admin.users.delete.title")}</h2>
            <p style={{ color: "#475569", marginBottom: 24 }}>
              {t("admin.users.delete.message_prefix")} <strong>{deleteConfirm.nom_complet}</strong> ? {t("admin.users.delete.message_suffix")}
            </p>
            <div style={styles.modalFooter}>
              <button style={styles.btnSecondary} onClick={() => setDeleteConfirm(null)}>{t("admin.users.modal.cancel")}</button>
              <button
                style={{ ...styles.btnPrimary, background: "#ef4444" }}
                onClick={() => handleDelete(deleteConfirm.id)}
              >
                {t("admin.users.action.delete")}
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
    background: "#f3f4f6",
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
    display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 18, marginBottom: 28,
  },
  statCard: {
    background: "#fff", borderRadius: 16, padding: "22px 30px",
    border: "1px solid #e5e7eb", display: "flex",
    flexDirection: "column", gap: 10,
    minHeight: 138,
  },
  statLabel: { fontSize: 13, color: "#64748b", fontWeight: 500 },
  statValue: { fontSize: 36, fontWeight: 700, display: "flex", alignItems: "center", gap: 10, color: "#0f172a" },
  tableCard: {
    background: "#fff", borderRadius: 16, border: "1px solid #e5e7eb",
    overflow: "hidden",
  },
  tableHeader: {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    padding: "24px 28px 14px", borderBottom: "none",
  },
  tableTitle: { fontWeight: 700, fontSize: 15, color: "#0f172a", margin: 0 },
  tableSubtitle: { fontSize: 13, color: "#fff", margin: "4px 0 0" },
  btnAdd: {
    background: "#f51f0a", color: "#fff", border: "none", borderRadius: 12,
    padding: "10px 22px", fontSize: 14, fontWeight: 600, cursor: "pointer",
  },
  searchWrap: { position: "relative", width: "100%", padding: "0 28px 14px" },
  searchIcon: {
    position: "absolute",
    left: 40,
    top: "40%",
    transform: "translateY(-50%)",
    color: "#94a3b8",
    pointerEvents: "none",
    display: "flex",
    alignItems: "center",
  },
  search: {
    border: "1px solid #e5e7eb", borderRadius: 10, padding: "10px 16px 10px 44px",
    fontSize: 14, color: "#334155", outline: "none", width: "100%", background: "#f3f4f6",
  },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    padding: "12px 20px", textAlign: "center", fontSize: 12,
    fontWeight: 600, color: "#94a3b8", textTransform: "uppercase",
    letterSpacing: "0.05em", borderBottom: "1px solid #eef2f7", background: "#f8fafc",
    whiteSpace: "nowrap",
  },
  tr: { borderBottom: "1px solid #f1f5f9", transition: "background .15s" },
  td: { padding: "14px 20px", verticalAlign: "middle" },
  empCell: { display: "flex", alignItems: "center", gap: 12 },
  avatar: {
    width: 36, height: 36, borderRadius: "50%", display: "flex",
    alignItems: "center", justifyContent: "center",
    fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0,
  },
  empName: { fontWeight: 600, fontSize: 14, color: "#0f172a" },
  empSub: { fontSize: 13, color: "#475569", marginTop: 2 },
  deptBadge: {
    color: "#475569", fontSize: 12, fontWeight: 500,
  },
  statusPill: { borderRadius: 999, padding: "4px 12px", fontSize: 12, fontWeight: 700 },
  statusActivePill: { background: "#dcfce7", color: "#15803d" },
  statusInactivePill: { background: "#e2e8f0", color: "#64748b" },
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
  formGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 12, fontWeight: 600, color: "#475569" },
  input: {
    border: "1px solid #e2e8f0", borderRadius: 10, padding: "10px 14px",
    fontSize: 14, color: "#0f172a", outline: "none", background: "#fff",
  },
  formError: { color: "#ef4444", fontSize: 12, marginTop: 6 },
  modalFooter: { display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 28 },
};
