import clsx, { type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Combine des classes conditionnelles et résout les conflits Tailwind (la dernière gagne). */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
