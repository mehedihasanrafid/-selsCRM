import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency in Bangladeshi Taka (৳) with South Asian numbering convention (Lakhs, Crores)
 * e.g. 12450000 -> "৳ 1,24,50,000"
 */
export function formatBDT(val: number): string {
  if (isNaN(val)) return "৳ 0";
  const isNegative = val < 0;
  const absVal = Math.abs(Math.round(val));
  const s = absVal.toString();
  
  if (s.length <= 3) {
    return `${isNegative ? '-' : ''}৳ ${s}`;
  }
  
  const last3 = s.substring(s.length - 3);
  const otherNumbers = s.substring(0, s.length - 3);
  const withCommas = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  
  return `${isNegative ? '-' : ''}৳ ${withCommas},${last3}`;
}

/**
 * Format date in Asia/Dhaka standard
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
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
 * Standardize BD Phone numbers
 */
export function normalizeBDPhone(phone: string): string {
  if (!phone) return "";
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+880")) return cleaned;
  if (cleaned.startsWith("880")) return `+${cleaned}`;
  if (cleaned.startsWith("0")) return `+88${cleaned}`;
  return `+880${cleaned}`;
}
