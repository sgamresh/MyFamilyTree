export function generateUniqueId(prefix = "m") {
  const partA = Date.now().toString(36);
  const partB = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${partA}-${partB}`;
}

export function ensureArray(value) {
  return Array.isArray(value) ? value : [];
}

export function initialsFromName(name) {
  return String(name || "")
    .split(" ")
    .map((part) => part[0] || "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
