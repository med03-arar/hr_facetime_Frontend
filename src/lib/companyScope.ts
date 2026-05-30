export function getCurrentCompany(): string {
  if (typeof window === "undefined") return "";

  try {
    const raw = localStorage.getItem("current_user") || localStorage.getItem("user");
    if (!raw) return "";

    const user = JSON.parse(raw);

    return user.nom_entreprise || user.company || user.entreprise || "";
  } catch {
    return "";
  }
}

export function appendCompanyParam(url: string): string {
  const company = getCurrentCompany();

  if (!company) return url;

  const separator = url.includes("?") ? "&" : "?";

  return `${url}${separator}nom_entreprise=${encodeURIComponent(company)}`;
}
