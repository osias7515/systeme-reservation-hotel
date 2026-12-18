import {
  addDays,
  differenceInCalendarDays,
  format,
  parseISO,
} from 'date-fns';
import { fr } from 'date-fns/locale';

export const todayISO = () => format(new Date(), 'yyyy-MM-dd');

export const addDaysISO = (iso: string, days: number) =>
  format(addDays(parseISO(iso), days), 'yyyy-MM-dd');

export const nights = (checkIn: string, checkOut: string) =>
  Math.max(0, differenceInCalendarDays(parseISO(checkOut), parseISO(checkIn)));

export const money = (value: number) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value);

export const shortDate = (iso: string) =>
  format(parseISO(iso), 'd MMM', { locale: fr });

export const longDate = (iso: string) =>
  format(parseISO(iso), 'EEEE d MMMM yyyy', { locale: fr });

export const dayNumber = (iso: string) => format(parseISO(iso), 'dd');

export const dayLetter = (iso: string) =>
  format(parseISO(iso), 'EEEEE', { locale: fr });

export const monthLabel = (iso: string) =>
  format(parseISO(iso), 'MMMM yyyy', { locale: fr });

export const isWeekend = (iso: string) => {
  const d = parseISO(iso).getDay();
  return d === 0 || d === 6;
};

export const fullName = (c?: { firstName: string; lastName: string } | null) =>
  c ? `${c.firstName} ${c.lastName}` : '—';

export const initials = (c?: { firstName: string; lastName: string } | null) =>
  c ? `${c.firstName[0] ?? ''}${c.lastName[0] ?? ''}`.toUpperCase() : '—';

export const bookingStatusLabel: Record<string, string> = {
  confirmed: 'Confirmée',
  checked_in: 'En séjour',
  completed: 'Terminée',
  cancelled: 'Annulée',
};

export const bookingStatusTone: Record<string, string> = {
  confirmed: 'bg-brass/12 text-[#7d6135] border-brass/30',
  checked_in: 'bg-night/8 text-night border-night/25',
  completed: 'bg-ash/10 text-ash border-ash/25',
  cancelled: 'bg-terracotta/10 text-terracotta border-terracotta/25',
};

export const roomStatusLabel: Record<string, string> = {
  available: 'Disponible',
  maintenance: 'Entretien',
  hidden: 'Masquée',
};
