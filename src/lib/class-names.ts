import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Menggabungkan kelas Tailwind CSS secara aman tanpa konflik utilitas. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
