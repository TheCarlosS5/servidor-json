export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function formatDate(isoDate) {
  if (!isoDate) return "—";
  const parts = String(isoDate).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatNota(nota) {
  const num = Number(nota);
  if (Number.isNaN(num)) return "—";
  return num.toFixed(1);
}

export function parseTypedValue(raw, type) {
  if (type === "boolean") {
    return raw === true || raw === "true";
  }
  if (type === "number") {
    return Number(raw);
  }
  if (type === "fk") {
    const trimmed = String(raw).trim();
    return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
  }
  return String(raw ?? "").trim();
}
