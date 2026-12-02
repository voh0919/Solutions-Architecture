// Display-only formatting for spreadsheet cells in view mode.
// Stored values and edit mode are untouched; anything that isn't a plain
// number is shown exactly as typed.
const NUMERIC = /^-?\$?\s*-?[\d,]*\.?\d+$/;

export function formatCellDisplay(value, type) {
  if (value === null || value === undefined) return value;
  const raw = String(value).trim();
  if (!raw || !NUMERIC.test(raw)) return value;

  const n = Number(raw.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(n)) return value;

  if (type === "currency") {
    const hasCents = Math.round(n * 100) % 100 !== 0;
    const abs = Math.abs(n).toLocaleString("en-US", {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: 2,
    });
    return n < 0 ? `-$${abs}` : `$${abs}`;
  }
  if (type === "number") {
    return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
  }
  return value;
}
