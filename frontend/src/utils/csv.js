function escapeCsv(value) {
  const stringValue = value == null ? "" : String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}

export function exportCsv(filename, headers, rows) {
  const headerRow = headers.map((h) => escapeCsv(h.label)).join(",");
  const bodyRows = rows.map((row) =>
    headers.map((h) => escapeCsv(row[h.key])).join(",")
  );
  const csvText = [headerRow, ...bodyRows].join("\n");

  const blob = new Blob(["\uFEFF" + csvText], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
