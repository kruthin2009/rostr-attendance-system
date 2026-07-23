import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface PDFReportOptions {
  title: string;
  subtitle?: string;
  columns: string[];
  rows: (string | number)[][];
  summary?: { label: string; value: string | number }[];
  filename: string;
}

/** Generates a real, downloadable PDF report — title, optional summary
 *  stat row, and a formatted table — used for attendance/class/student
 *  reports across the Admin and Teacher dashboards. */
export function downloadPDF(opts: PDFReportOptions): void {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFontSize(18);
  doc.setTextColor(20, 34, 56);
  doc.text(opts.title, 40, 46);

  doc.setFontSize(10);
  doc.setTextColor(120, 120, 120);
  doc.text(opts.subtitle || `Generated ${new Date().toLocaleString()}`, 40, 64);

  let startY = 84;

  if (opts.summary?.length) {
    const boxWidth = (pageWidth - 80) / opts.summary.length;
    opts.summary.forEach((s, i) => {
      const x = 40 + i * boxWidth;
      doc.setDrawColor(220, 220, 220);
      doc.roundedRect(x, startY, boxWidth - 10, 46, 4, 4);
      doc.setFontSize(14);
      doc.setTextColor(201, 162, 39);
      doc.text(String(s.value), x + 10, startY + 22);
      doc.setFontSize(9);
      doc.setTextColor(130, 130, 130);
      doc.text(s.label, x + 10, startY + 36);
    });
    startY += 66;
  }

  autoTable(doc, {
    head: [opts.columns],
    body: opts.rows,
    startY,
    styles: { fontSize: 9, cellPadding: 6 },
    headStyles: { fillColor: [20, 34, 56], textColor: [255, 255, 255] },
    alternateRowStyles: { fillColor: [246, 244, 238] }
  });

  doc.save(opts.filename);
}
