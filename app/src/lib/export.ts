export async function loadPdf() {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  return { jsPDF, autoTable }
}
type JsPDF = import('jspdf').jsPDF

export type Col<T> = { header: string; value: (row: T) => string | number }

function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500)
}

export function exportCsv<T>(name: string, cols: Col<T>[], rows: T[]) {
  const esc = (v: string | number) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const text = [cols.map((c) => esc(c.header)).join(','), ...rows.map((r) => cols.map((c) => esc(c.value(r))).join(','))].join('\n')
  download(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }), name.endsWith('.csv') ? name : name + '.csv')
}

export async function exportPdf<T>(name: string, title: string, subtitle: string, cols: Col<T>[], rows: T[], extra?: (doc: JsPDF, y: number) => number) {
  const { jsPDF, autoTable } = await loadPdf()
  const doc = new jsPDF({ orientation: cols.length > 6 ? 'landscape' : 'portrait', unit: 'pt' })
  doc.setFontSize(16)
  doc.setTextColor(20, 35, 94)
  doc.text(title, 40, 48)
  doc.setFontSize(10)
  doc.setTextColor(107, 117, 145)
  doc.text(subtitle, 40, 66)
  let y = 84
  if (extra) y = extra(doc, y)
  autoTable(doc, {
    startY: y,
    head: [cols.map((c) => c.header)],
    body: rows.map((r) => cols.map((c) => String(c.value(r) ?? ''))),
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [20, 35, 94] },
    alternateRowStyles: { fillColor: [244, 246, 251] },
    margin: { left: 40, right: 40 },
  })
  doc.save(name.endsWith('.pdf') ? name : name + '.pdf')
}

