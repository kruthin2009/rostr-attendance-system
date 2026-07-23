import * as XLSX from "xlsx";

/** Generates a real, downloadable .xlsx workbook from tabular data — one
 *  sheet, auto-sized-ish columns. Used alongside CSV/PDF for reports that
 *  need to land directly in a spreadsheet workflow. */
export function downloadExcel(filename: string, sheetName: string, rows: Record<string, string | number>[]): void {
  if (!rows.length) return;
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const colWidths = Object.keys(rows[0]).map((key) => ({
    wch: Math.max(key.length, ...rows.map((r) => String(r[key] ?? "").length)) + 2
  }));
  worksheet["!cols"] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename);
}

/** Multi-sheet variant — used for the "full report" export (one sheet per class). */
export function downloadExcelMultiSheet(filename: string, sheets: { name: string; rows: Record<string, string | number>[] }[]): void {
  const workbook = XLSX.utils.book_new();
  sheets.forEach((s) => {
    if (!s.rows.length) return;
    const worksheet = XLSX.utils.json_to_sheet(s.rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, s.name.slice(0, 31));
  });
  XLSX.writeFile(workbook, filename);
}
