/**
 * CSV Formatting and Security Utilities
 * Includes Formula Injection Protection (CSV Injection / DDE)
 */

const FORMULA_TRIGGERS = new Set(["=", "+", "-", "@"]);

/**
 * Neutralizes potentially malicious spreadsheet formulas by prepending a single quote.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  let str = String(value);

  // Neutralize formula injection
  if (str.length > 0 && FORMULA_TRIGGERS.has(str[0])) {
    str = `'${str}`;
  }

  // Escape quotes and wrap if commas, quotes, or newlines are present
  if (str.includes('"') || str.includes(",") || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

/**
 * Converts headers and row objects into a formatted CSV string.
 */
export function formatCsv(
  columns: Array<{ key: string; label: string }>,
  rows: Array<Record<string, unknown>>
): string {
  const headerLine = columns.map((col) => sanitizeCsvCell(col.label)).join(",");
  const dataLines = rows.map((row) =>
    columns.map((col) => sanitizeCsvCell(row[col.key])).join(",")
  );

  return [headerLine, ...dataLines].join("\r\n");
}
