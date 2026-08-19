import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Junta classes condicionais resolvendo conflitos do Tailwind (última vence). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
