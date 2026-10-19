import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(n: number, locale = "tr") {
  return new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US").format(n);
}
