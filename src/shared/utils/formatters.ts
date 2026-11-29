import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { timestamp } from "./dates";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency in Bangladeshi Taka (৳) with South Asian numbering convention (Lakhs, Crores)
 * e.g. 12450000 -> "৳ 1,24,50,000"
 */
export function formatBDT(value: number | string): string {
  const raw=typeof value==='number' ? (Number.isFinite(value)?value.toFixed(2):'0.00') : String(value || '0');
  const match=/^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(raw);
  if(!match)return '৳ 0';
  const [,negative,whole,fraction='']=match;
  const tail=whole.slice(-3),head=whole.slice(0,-3).replace(/\B(?=(\d{2})+(?!\d))/g,',');
  const amount=head?`${head},${tail}`:tail;
  return `${negative?'−':''}৳ ${amount}${fraction && fraction!=='00'?'.'+fraction.padEnd(2,'0'):''}`;
}

/**
 * Format date in Asia/Dhaka standard
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(timestamp(dateStr));
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Dhaka",
    });
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(timestamp(dateStr));
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Dhaka",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return dateStr;
  }
}

export function formatTime(timeStr: string): string {
  if (!timeStr) return "";
  return timeStr;
}

/**
 * Standardize BD Phone numbers (+880 or 01XXX-XXXXXX)
 */
export { normalizeBDPhone } from './identity';

/**
 * Format file size in KB / MB
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

/**
 * Export array of objects to downloadable CSV file
 */
export function exportToCSV(filename: string, rows: Record<string, any>[]) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((fieldName) => {
          const val = row[fieldName] ?? "";
          const raw = String(val);
          const safe = /^[=+@\t\r-]/.test(raw) ? "'" + raw : raw;
          const escaped = safe.replace(/"/g, '""');
          return `"${escaped}"`;
        })
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
