"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useApp } from "@/context/AppContext";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const USERS_API_BASE = process.env.NEXT_PUBLIC_USERS_API_BASE ?? `${API_ORIGIN}/api/v1/users`;

type Profile = {
  id?: string | number;
  email: string;
  password: string;
  nom_complet: string;
  nom_entreprise: string;
  role: string;
  dept: string;
  tel: string;
  date_embauche: string;
  avatar_url?: string;
};

type StoredUser = {
  id?: string | number;
  email?: string;
  password?: string;
  nom_complet?: string;
  nom_entreprise?: string;
  role?: string;
  dept?: string;
  tel?: string;
  date_embauche?: string;
  name?: string;
  full_name?: string;
  avatar_url?: string;
};

const defaultProfile: Profile = {
  email: "user@google.com",
  password: "",
  nom_complet: "user",
  nom_entreprise: "HR FaceTime",
  role: "Employé",
  dept: "Ressources Humaines",
  tel: "+212 6 00 00 00 00",
  date_embauche: "15 Janvier 2023",
};

const editableFields = ["email", "password", "nom_complet", "role", "dept", "tel", "date_embauche"] as const;

type EditableField = (typeof editableFields)[number];

type ProfileForm = Pick<Profile, EditableField>;

function Icon({ type }: { type: "user" | "mail" | "company" | "department" | "job" | "calendar" | "location" | "phone" }) {
  const cls = "w-6 h-6 text-[#2f6bff]";

  switch (type) {
    case "mail":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>;
    case "company":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h.01M12 7h.01M16 7h.01M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01" /></svg>;
    case "department":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16v12H4z" /><path d="M8 7V5h8v2" /><path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01" /></svg>;
    case "job":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="7" width="18" height="12" rx="2" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /><path d="M3 12h18" /></svg>;
    case "calendar":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M8 2v4M16 2v4M3 10h18" /></svg>;
    case "location":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 21s6-5.3 6-11a6 6 0 0 0-12 0c0 5.7 6 11 6 11Z" /><circle cx="12" cy="10" r="2.5" /></svg>;
    case "phone":
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07A19.5 19.5 0 0 1 5.15 12.8 19.86 19.86 0 0 1 2.08 4.18 2 2 0 0 1 4.06 2h3a2 2 0 0 1 2 1.72c.12.92.34 1.82.65 2.66a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.42-1.17a2 2 0 0 1 2.11-.45c.84.31 1.74.53 2.66.65A2 2 0 0 1 22 16.92Z" /></svg>;
    case "user":
    default:
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4" /><path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" /></svg>;
  }
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  trailing,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  trailing?: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-700">{label}</span>
      <div className="relative">
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={`w-full rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-900 outline-none transition focus:border-[#2f6bff] focus:ring-4 focus:ring-[#2f6bff]/10 ${trailing ? "pr-24" : ""}`}
        />
        {trailing ? <div className="absolute inset-y-0 right-3 flex items-center">{trailing}</div> : null}
      </div>
    </label>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        type="text"
        value={value}
        readOnly
        className="w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-500 outline-none"
      />
    </label>
  );
}

function getInitials(name?: string) {
  if (!name) return "??";
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function getAvatarGradient(name?: string) {
  const palette = ["from-[#1565ff] to-[#4d4df8]", "from-[#0f766e] to-[#14b8a6]", "from-[#9333ea] to-[#db2777]", "from-[#f97316] to-[#ef4444]"];
  const seed = (name ?? "").split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return palette[seed % palette.length];
}

function parseStoredProfile(source?: StoredUser | null): ProfileForm {
  return {
    email: source?.email ?? defaultProfile.email,
    password: "",
    nom_complet: source?.nom_complet ?? source?.full_name ?? source?.name ?? defaultProfile.nom_complet,
    role: source?.role ?? defaultProfile.role,
    dept: source?.dept ?? defaultProfile.dept,
    tel: source?.tel ?? defaultProfile.tel,
    date_embauche: source?.date_embauche ?? defaultProfile.date_embauche,
  };
}

export default function MonProfilPage() {
  const { lang } = useApp();
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [profileId, setProfileId] = useState<string | number | null>(null);
  const [form, setForm] = useState<ProfileForm>(parseStoredProfile(defaultProfile));
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem("access_token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const formatDate = (value?: string) => {
    if (!value) return defaultProfile.date_embauche;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    const locale = lang === "ar" ? "ar" : lang === "en" ? "en-GB" : "fr-FR";
    return parsed.toLocaleDateString(locale, { day: "2-digit", month: "long", year: "numeric" });
  };

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);

      try {
        const storedUser = localStorage.getItem("user");
        const currentUser = localStorage.getItem("current_user");
        const parsedUser = storedUser ? (JSON.parse(storedUser) as StoredUser) : null;
        const parsedCurrentUser = currentUser ? (JSON.parse(currentUser) as StoredUser) : null;
        const source = parsedCurrentUser ?? parsedUser ?? {};
        const email = source.email ?? defaultProfile.email;

        const response = await fetch(`${USERS_API_BASE}/`, {
          headers: getAuthHeaders(),
        });

        if (!response.ok) {
          throw new Error("Impossible de charger le profil depuis la base.");
        }

        const raw = await response.json();
        const records: StoredUser[] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.results)
            ? raw.results
            : Array.isArray(raw?.items)
              ? raw.items
              : Array.isArray(raw?.data)
                ? raw.data
                : [];

        const matched = records.find((user) => (user.email ?? "").toLowerCase() === email.toLowerCase());
        const profileSource = matched ? { ...matched, ...source } : source;

        setProfile({
          id: matched?.id ?? source.id,
          email: profileSource.email ?? email,
          password: profileSource.password ?? defaultProfile.password,
          nom_complet: profileSource.nom_complet ?? profileSource.full_name ?? profileSource.name ?? defaultProfile.nom_complet,
          nom_entreprise: profileSource.nom_entreprise ?? defaultProfile.nom_entreprise,
          role: profileSource.role ?? defaultProfile.role,
          dept: profileSource.dept ?? defaultProfile.dept,
          tel: profileSource.tel ?? defaultProfile.tel,
          date_embauche: formatDate(profileSource.date_embauche),
          avatar_url: profileSource.avatar_url,
        });
        setProfileId(matched?.id ?? source.id ?? null);
        setForm(parseStoredProfile(profileSource));
      } catch {
        try {
          const storedUser = localStorage.getItem("user");
          const currentUser = localStorage.getItem("current_user");
          const parsedUser = storedUser ? (JSON.parse(storedUser) as StoredUser) : null;
          const parsedCurrentUser = currentUser ? (JSON.parse(currentUser) as StoredUser) : null;
          const source = parsedCurrentUser ?? parsedUser ?? {};

          setProfile({
            id: source.id,
            email: source.email ?? defaultProfile.email,
            password: source.password ?? defaultProfile.password,
            nom_complet: source.nom_complet ?? source.full_name ?? source.name ?? defaultProfile.nom_complet,
            nom_entreprise: source.nom_entreprise ?? defaultProfile.nom_entreprise,
            role: source.role ?? defaultProfile.role,
            dept: source.dept ?? defaultProfile.dept,
            tel: source.tel ?? defaultProfile.tel,
            date_embauche: source.date_embauche ? formatDate(source.date_embauche) : defaultProfile.date_embauche,
            avatar_url: source.avatar_url,
          });
          setProfileId(source.id ?? null);
          setForm(parseStoredProfile(source));
        } catch {
          setProfile(defaultProfile);
          setProfileId(null);
          setForm(parseStoredProfile(defaultProfile));
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [lang]);

  const handleFieldChange = (field: EditableField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setStatus(null);

    // Validate password confirmation if a new password was provided
    if (form.password && form.password !== confirmPassword) {
      setStatus({ type: "error", message: "Les mots de passe ne correspondent pas." });
      setSaving(false);
      return;
    }

    const payload: StoredUser = {
      ...profile,
      ...form,
      nom_entreprise: profile.nom_entreprise,
      avatar_url: profile.avatar_url,
    };

    if (!payload.password) {
      delete payload.password;
    }

    try {
      if (profileId !== null) {
        await fetch(`${USERS_API_BASE}/${profileId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify(payload),
        });
      }
    } catch {
      // On garde la sauvegarde locale même si l'API n'est pas disponible.
    }

    // Do not store the password in localStorage: strip it before saving
    const safePayload = { ...payload } as any;
    if (safePayload.password) delete safePayload.password;
    localStorage.setItem("user", JSON.stringify(safePayload));
    localStorage.setItem("current_user", JSON.stringify(safePayload));

    setProfile({
      ...profile,
      email: form.email,
      nom_complet: form.nom_complet,
      role: form.role,
      dept: form.dept,
      tel: form.tel,
      nom_entreprise: profile.nom_entreprise,
      date_embauche: form.date_embauche,
      password: defaultProfile.password,
      avatar_url: profile.avatar_url,
    });
    setStatus({ type: "success", message: "Profil mis à jour avec succès." });
    setSaving(false);
  };

  return (
    <main className="flex-1 bg-[#f6f7fb] min-h-screen px-6 py-6 md:px-10">
      <div className="max-w-6xl mx-auto">
       
        <section className="mt-4 rounded-3xl overflow-hidden bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-slate-200/70">
          <div className="bg-gradient-to-r from-[#1565ff] via-[#4d4df8] to-[#a100ff] px-8 py-8 md:px-10 md:py-10">
            <div className="flex flex-col md:flex-row md:items-center gap-6 text-white">
              <div className={`w-24 h-24 rounded-full border-4 border-white/25 bg-gradient-to-br ${getAvatarGradient(profile.nom_complet)} flex items-center justify-center shrink-0 overflow-hidden shadow-lg`}>
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.nom_complet}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-extrabold tracking-wide">{getInitials(profile.nom_complet)}</span>
                )}
              </div>
              <div>
                <div className="text-3xl font-extrabold leading-tight">{profile.nom_complet}</div>
                <div className="mt-2 text-lg font-medium text-white/95">{profile.role}</div>
                <div className="mt-1 text-white/80">{profile.nom_entreprise}</div>
              </div>
            </div>
          </div>

          <div className="px-6 py-6 md:px-8 md:py-8">
            {loading ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 text-slate-500 text-sm">
                Chargement des informations depuis la base...
              </div>
            ) : null}

            {status ? (
              <div className={`mb-6 rounded-2xl border px-4 py-3 text-sm ${status.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>
                {status.message}
              </div>
            ) : null}

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <TextField
                  label="Nom complet"
                  value={form.nom_complet}
                  onChange={(value) => handleFieldChange("nom_complet", value)}
                />
                <TextField
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={(value) => handleFieldChange("email", value)}
                />
                <TextField
                  label="Nouveau mot de passe"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(value) => handleFieldChange("password", value)}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#2f6bff] transition hover:bg-[#2f6bff]/10"
                    >
                      {showPassword ? "Masquer" : "Afficher"}
                    </button>
                  }
                />
                <TextField
                  label="Confirmer mot de passe"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(value) => setConfirmPassword(value)}
                />
                <TextField
                  label="Téléphone"
                  value={form.tel}
                  onChange={(value) => handleFieldChange("tel", value)}
                />
                <ReadOnlyField label="Entreprise" value={profile.nom_entreprise} />
                <ReadOnlyField label="Département" value={form.dept} />
                <ReadOnlyField
                  label="Poste"
                  value={form.role}
                />
                <ReadOnlyField label="Date d'embauche" value={form.date_embauche} />
              </div>

              <div className="flex flex-col md:flex-row md:items-center gap-4 justify-between rounded-2xl bg-transparent px-5 py-3">
                
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center rounded-2xl bg-[#1565ff] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#1565ff]/25 transition hover:bg-[#0f4fd2] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {saving ? "Enregistrement..." : "Enregistrer les modifications"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
