import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import {
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { Booking, Planning as PlanningData } from '../../lib/types';
import {
  addDaysISO,
  bookingStatusLabel,
  dayLetter,
  dayNumber,
  fullName,
  isWeekend,
  money,
  monthLabel,
  nights,
  shortDate,
  todayISO,
} from '../../lib/format';
import { useToast } from '../../components/Toast';
import { ErrorNote, Modal, PageHeader, Spinner } from '../../components/ui';

const DAYS = 21;

export function Planning() {
  const today = todayISO();
  const [from, setFrom] = useState(addDaysISO(today, -2));
  const [data, setData] = useState<PlanningData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const to = addDaysISO(from, DAYS);
  const days = useMemo(
    () => Array.from({ length: DAYS }, (_, i) => addDaysISO(from, i)),
    [from],
  );

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api.get<PlanningData>(`/bookings/planning?from=${from}&to=${to}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from]);

  const shift = (delta: number) => setFrom(addDaysISO(from, delta));

  const occupiedPerDay = (date: string) =>
    data
      ? new Set(
          data.bookings
            .filter((b) => b.checkIn <= date && b.checkOut > date)
            .map((b) => b.room.id),
        ).size
      : 0;

  const changeStatus = async (booking: Booking, status: string) => {
    setBusy(true);
    try {
      const updated = await api.patch<Booking>(`/bookings/${booking.id}/status`, { status });
      setSelected(updated);
      toast(`Réservation ${booking.reference} mise à jour.`);
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const rangeLabel =
    days.length > 0
      ? `${shortDate(days[0])} — ${shortDate(days[days.length - 1])} ${new Date(
          `${days[days.length - 1]}T12:00:00`,
        ).getFullYear()}`
      : '';

  return (
    <div>
      <PageHeader
        eyebrow="Planning"
        title="Le mois, d’un seul regard."
        description="Trois semaines de séjours par chambre. Cliquez sur une réservation pour la consulter ou la faire évoluer."
        actions={
          <>
            <div className="flex items-center border border-ink/12 bg-white">
              <button
                type="button"
                onClick={() => shift(-7)}
                className="flex h-10 w-10 items-center justify-center border-r border-ink/10 text-ash hover:text-ink"
                aria-label="Semaine précédente"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => setFrom(addDaysISO(today, -2))}
                className="h-10 border-r border-ink/10 px-4 text-[10px] uppercase tracking-[0.12em] text-ink hover:bg-ivory"
              >
                Aujourd’hui
              </button>
              <button
                type="button"
                onClick={() => shift(7)}
                className="flex h-10 w-10 items-center justify-center text-ash hover:text-ink"
                aria-label="Semaine suivante"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <Link to="/hotel/admin/reservations?new=1" className="btn btn-dark">
              <CalendarDays size={14} /> Réserver
            </Link>
          </>
        }
      />

      {error && <ErrorNote message={error} onRetry={load} />}

      <div className="admin-card mb-4 flex flex-wrap items-center justify-between gap-4 px-4 py-3">
        <div className="flex flex-wrap items-center gap-5">
          <span className="font-display text-xl">{rangeLabel}</span>
          <span className="text-[11px] text-ash">
            {data?.bookings.length ?? 0} séjours · {data?.rooms.length ?? 0} chambres
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[10px] uppercase tracking-[0.1em] text-ash">
          <Legend className="bg-brass/30 border-brass" label="Confirmée" />
          <Legend className="bg-night border-night" label="En séjour" />
          <Legend className="bg-ash/20 border-ash" label="Terminée" />
          <Legend className="bg-ivory border-brass/20" label="Libre" />
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        <div className="max-h-[70vh] overflow-auto" data-lenis-prevent>
          <div className="min-w-[1400px]">
            {/* Header */}
            <div
              className="sticky top-0 z-30 grid border-b border-ink/10 bg-white"
              style={{ gridTemplateColumns: `200px repeat(${DAYS}, 56px)` }}
            >
              <div className="sticky left-0 z-40 flex items-center border-r border-ink/10 bg-white px-4 py-3">
                <span className="label">Chambres</span>
              </div>
              {days.map((d) => (
                <div
                  key={d}
                  className={`border-r border-ink/6 py-2 text-center ${
                    d === today ? 'bg-brass/10' : isWeekend(d) ? 'bg-ivory/60' : ''
                  }`}
                >
                  <p className="text-[8px] uppercase tracking-[0.1em] text-ash">{dayLetter(d)}</p>
                  <p
                    className={`text-[12px] ${
                      d === today ? 'font-bold text-ink' : 'text-ink/70'
                    }`}
                  >
                    {dayNumber(d)}
                  </p>
                </div>
              ))}
            </div>

            {/* Occupation summary */}
            <div
              className="grid border-b border-ink/8 bg-[#faf7f1]"
              style={{ gridTemplateColumns: `200px repeat(${DAYS}, 56px)` }}
            >
              <div className="sticky left-0 z-20 flex items-center gap-2 border-r border-ink/10 bg-[#faf7f1] px-4 py-2">
                <span className="text-[9px] uppercase tracking-[0.12em] text-ash">Occupation</span>
              </div>
              {days.map((d) => {
                const count = occupiedPerDay(d);
                const total = data?.rooms.length || 1;
                return (
                  <div key={d} className="border-r border-ink/6 px-1 py-2">
                    <div className="h-1.5 w-full bg-ink/8">
                      <div
                        className="h-1.5 bg-brass"
                        style={{ width: `${Math.round((count / total) * 100)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-center text-[8px] text-ash">
                      {count}/{total}
                    </p>
                  </div>
                );
              })}
            </div>

            {loading && (
              <div className="flex items-center justify-center gap-3 py-24 text-ash">
                <Spinner /> Chargement du planning…
              </div>
            )}

            {!loading &&
              data?.rooms.map((room) => {
                const roomBookings = data.bookings.filter((b) => b.room.id === room.id);
                return (
                  <div
                    key={room.id}
                    className="group grid border-b border-ink/6"
                    style={{ gridTemplateColumns: `200px repeat(${DAYS}, 56px)` }}
                  >
                    <div
                      className="sticky left-0 z-20 flex items-center gap-2 border-r border-ink/10 bg-white px-4 py-2 group-hover:bg-[#fbf8f2]"
                      style={{ gridRow: 1 }}
                    >
                      <span className="font-display text-base">{room.number}</span>
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-semibold text-ink/80">{room.name}</p>
                        <p className="truncate text-[8px] uppercase tracking-[0.08em] text-ash">
                          {room.category.name}
                        </p>
                      </div>
                      {room.status === 'maintenance' && (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-terracotta" title="En entretien" />
                      )}
                    </div>

                    {days.map((d) => (
                      <div
                        key={d}
                        style={{ gridRow: 1 }}
                        className={`h-[50px] border-r border-ink/6 ${
                          d === today ? 'bg-brass/4' : isWeekend(d) ? 'bg-ivory/40' : ''
                        }`}
                      />
                    ))}

                    {roomBookings.map((b) => {
                      const start = Math.max(
                        0,
                        differenceInCalendarDays(parseISO(b.checkIn), parseISO(from)),
                      );
                      const end = Math.min(
                        DAYS,
                        differenceInCalendarDays(parseISO(b.checkOut), parseISO(from)),
                      );
                      if (end <= start) return null;
                      const style = {
                        gridColumn: `${2 + start} / ${2 + end}`,
                        gridRow: 1,
                      };
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setSelected(b)}
                          style={style}
                          title={`${fullName(b.client)} · ${shortDate(b.checkIn)} → ${shortDate(b.checkOut)} · ${money(b.total)}`}
                          className={`z-10 mx-0.5 my-[7px] flex h-9 items-center gap-1.5 overflow-hidden border-l-2 px-2 text-left text-[10px] transition hover:brightness-[0.97] ${
                            b.status === 'checked_in'
                              ? 'border-brass bg-night text-paper'
                              : b.status === 'completed'
                                ? 'border-ash/40 bg-ash/15 text-ash'
                                : 'border-brass bg-brass/25 text-ink'
                          }`}
                        >
                          <span className="truncate font-semibold">{b.client.lastName}</span>
                          <span className="ml-auto hidden truncate opacity-60 xl:inline">
                            {b.room.number}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      <p className="mt-3 flex items-center gap-2 text-[11px] text-ash">
        <ArrowUpRight size={12} /> Astuce : cliquez sur un séjour pour enregistrer une arrivée,
        un départ ou consulter le détail.
      </p>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? selected.room.name : ''}
        eyebrow={selected ? `Réservation ${selected.reference}` : ''}
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Client', fullName(selected.client)],
                ['Chambre', `${selected.room.number} · ${selected.room.category.name}`],
                ['Arrivée', shortDate(selected.checkIn)],
                ['Départ', shortDate(selected.checkOut)],
                ['Voyageurs', `${selected.adults + selected.children} personne(s)`],
                ['Nuits', String(nights(selected.checkIn, selected.checkOut))],
              ].map(([label, value]) => (
                <div key={label} className="border border-ink/8 bg-ivory px-3 py-2.5">
                  <p className="label text-[8px]">{label}</p>
                  <p className="mt-1 text-[12px] font-semibold">{value}</p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-y border-ink/10 py-3">
              <span className="label">Statut</span>
              <span className="pill border-ink/10">{bookingStatusLabel[selected.status]}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="label">Total du séjour</span>
              <span className="font-display text-2xl">{money(selected.total)}</span>
            </div>

            {selected.notes && (
              <p className="border border-brass/25 bg-brass/5 px-3 py-2 text-[12px] text-[#7d6135]">
                {selected.notes}
              </p>
            )}

            <div className="flex flex-wrap gap-2 border-t border-ink/10 pt-4">
              {selected.status === 'confirmed' && (
                <button
                  type="button"
                  className="btn btn-dark"
                  disabled={busy}
                  onClick={() => changeStatus(selected, 'checked_in')}
                >
                  {busy ? <Spinner /> : <LogIn size={14} />} Enregistrer l’arrivée
                </button>
              )}
              {selected.status === 'checked_in' && (
                <button
                  type="button"
                  className="btn btn-dark"
                  disabled={busy}
                  onClick={() => changeStatus(selected, 'completed')}
                >
                  {busy ? <Spinner /> : <LogOut size={14} />} Enregistrer le départ
                </button>
              )}
              {selected.status !== 'cancelled' && selected.status !== 'completed' && (
                <button
                  type="button"
                  className="btn btn-ghost text-terracotta"
                  disabled={busy}
                  onClick={() => changeStatus(selected, 'cancelled')}
                >
                  <X size={14} /> Annuler
                </button>
              )}
              <Link
                to="/hotel/admin/reservations"
                className="btn btn-ghost ml-auto"
                onClick={() => setSelected(null)}
              >
                Voir la liste <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-4 border-l-2 ${className}`} /> {label}
    </span>
  );
}
