import { Link, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Download,
  FileText,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import type { Booking } from '../lib/types';
import { API_URL } from '../lib/api';
import { bookingStatusLabel, longDate, money, nights, shortDate } from '../lib/format';

export function Confirmation() {
  const { state } = useLocation() as { state?: { booking?: Booking } };
  const booking = state?.booking;
  const reduce = useReducedMotion();

  const ticketUrl =
    booking && `${API_URL}/bookings/${booking.id}/ticket?email=${encodeURIComponent(
      booking.client.email,
    )}`;

  const downloadIcs = () => {
    if (!booking) return;
    const dt = (iso: string) => iso.replaceAll('-', '');
    const content = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ReHo//Reservation//FR',
      'BEGIN:VEVENT',
      `UID:${booking.reference}@reho.bj`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
      `DTSTART;VALUE=DATE:${dt(booking.checkIn)}`,
      `DTEND;VALUE=DATE:${dt(booking.checkOut)}`,
      `SUMMARY:Séjour au ReHo — ${booking.room.name}`,
      `DESCRIPTION:Réservation ${booking.reference}`,
      'LOCATION:Boulevard de la Marina, Cotonou, Bénin',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `reho-${booking.reference}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-night pb-24 pt-[76px] text-paper">
      <div className="container-x flex min-h-[calc(100vh-76px)] flex-col justify-center py-16">
        <motion.div
          initial={reduce ? false : { scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-8 flex h-16 w-16 items-center justify-center rounded-full border border-brass/50 text-brass"
        >
          <Check size={26} strokeWidth={1.5} />
        </motion.div>

        <p className="label label-light mb-4">Réservation confirmée</p>
        <h1 className="max-w-3xl font-display text-[clamp(2.6rem,5.5vw,5rem)] leading-[0.96]">
          Votre séjour
          <br />
          <em className="italic text-brass">est réservé.</em>
        </h1>

        {booking ? (
          <>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-paper/60">
              Merci {booking.client.firstName} {booking.client.lastName}. Votre ticket de séjour
              part à l’instant par e-mail vers{' '}
              <span className="text-paper/90">{booking.client.email}</span>. Votre référence est{' '}
              <span className="text-brass">{booking.reference}</span>.
            </p>

            <div className="mt-12 grid gap-px overflow-hidden border border-paper/12 bg-paper/12 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Chambre', value: booking.room.name, sub: `N° ${booking.room.number}` },
                {
                  label: 'Durée',
                  value: `${nights(booking.checkIn, booking.checkOut)} nuit(s)`,
                  sub: `${shortDate(booking.checkIn)} → ${shortDate(booking.checkOut)}`,
                },
                { label: 'Arrivée', value: shortDate(booking.checkIn), sub: 'dès 14 h 00' },
                { label: 'Prix du séjour', value: money(booking.total), sub: 'sur place' },
              ].map((item) => (
                <div key={item.label} className="bg-night px-5 py-6">
                  <p className="label label-light mb-2 text-[9px]">{item.label}</p>
                  <p className="font-display text-2xl">{item.value}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-paper/35">
                    {item.sub}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {ticketUrl && (
                <a href={ticketUrl} target="_blank" rel="noreferrer" className="btn btn-light">
                  <FileText size={14} /> Voir mon ticket
                </a>
              )}
              <button type="button" onClick={downloadIcs} className="btn btn-outline-light">
                <Download size={14} /> Ajouter à mon calendrier
              </button>
              <Link to="/" className="btn btn-outline-light">
                Retour à la maison <ArrowRight size={14} />
              </Link>
              <span className="text-[10px] uppercase tracking-[0.16em] text-paper/35">
                Statut : {bookingStatusLabel[booking.status]}
              </span>
            </div>

            <div className="mt-16 grid gap-8 border-t border-paper/12 pt-8 text-[12px] text-paper/50 sm:grid-cols-3">
              <p className="flex items-start gap-3">
                <MapPin size={15} className="mt-0.5 shrink-0 text-brass" />
                Boulevard de la Marina, Cotonou, Bénin
              </p>
              <p className="flex items-start gap-3">
                <Phone size={15} className="mt-0.5 shrink-0 text-brass" />
                +229 21 30 12 40
              </p>
              <p className="flex items-start gap-3">
                <Mail size={15} className="mt-0.5 shrink-0 text-brass" />
                bonjour@reho.bj
              </p>
            </div>

            <p className="mt-6 flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-paper/30">
              <CalendarDays size={12} /> {longDate(booking.checkIn)} → {longDate(booking.checkOut)}
            </p>
          </>
        ) : (
          <div className="mt-8">
            <p className="max-w-lg text-sm text-paper/60">
              Votre réservation a bien été enregistrée. Vérifiez votre boîte mail pour la
              confirmation, ou contactez-nous si vous ne recevez rien.
            </p>
            <div className="mt-8 flex gap-4">
              <Link to="/" className="btn btn-light">Retour à la maison</Link>
              <Link to="/chambres" className="btn btn-outline-light">Voir les chambres</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
