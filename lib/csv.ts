import { typeLabel } from "./dashboard";
import type { Transaction } from "./types";

const escape = (value: string | number | null | undefined) => {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

export function transactionsToCsv(transactions: Transaction[]) {
  const header = [
    "ID",
    "Tanggal",
    "Judul",
    "Kategori",
    "Dompet",
    "Jenis",
    "Metode",
    "Sumber",
    "Nominal",
    "Catatan",
  ];

  const lines = transactions.map((tx) =>
    [
      tx.id,
      tx.date,
      tx.title,
      tx.category,
      tx.wallet,
      typeLabel(tx.type),
      tx.method,
      tx.source,
      tx.amount,
      tx.notes ?? "",
    ]
      .map(escape)
      .join(";"),
  );

  return [header.map(escape).join(";"), ...lines].join("\r\n");
}

export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
