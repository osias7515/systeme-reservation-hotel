import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarRange, Check, Search, X } from 'lucide-react';
import { api } from '../../lib/api';
import type { Availability, AvailabilityRoom } from '../../lib/types';
import { addDaysISO, longDate, money, todayISO } from '../../lib/format';
import { ErrorNote, PageHeader, Spinner } from '../../components/ui';

export function AvailabilityPage() {
  const [checkIn, setCheckIn] = useState(addDaysISO(todayISO(), 1));
  const [checkOut, setCheckOut] = useState(addDaysISO(todayISO(), 3));
  const [guests, setGuests] = useState('2');
  const [data, setData] = useState<Availability | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'all' | 'available' | 'unavailable'>('all');

  const search = async () => {
    setError('');
    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError('La date de départ doit être postérieure à la date d’arrivée.');
      return;
    }
    setLoading(true);
    try {
      setData(
        await api.get<Availability>(
          `/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`,
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list = useMemo(() => {
    if (!data) return [];
    if (tab === 'available') return data.rooms.filter((r) => r.available);
    if (tab === 'unavailable') return data.rooms.filter((r) => !r.available);
    return data.rooms;
  }, [data, tab]);

  const available = data?.rooms.filter((r) => r.available).length ?? 0;
  const total = data?.rooms.length ?? 0;
  const rate = total ? Math.round(((total - available) / total) * 100) : 0;

  return (
    <div>
      <PageHeader
        eyebrow="Yield & occupation"
        title="Disponibilités"
        description="Vérifiez, pour une période et un nombre de voyageurs, ce que la maison peut encore vendre."
        actions={
          <Link to="/hotel/admin/planning" className="btn btn-ghost bg-white">
            <CalendarRange size={14} /> Voir le planning
          </Link>
        }
      />

      <div className="admin-card mb-5 p-4 sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_0.8fr_auto]"
        >
          <label className="block">
            <span className="label mb-1.5 block">Arrivée</span>
            <input
              type="date"
              className="field bg-white"
              min={todayISO()}
              value={checkIn}
              onChange={(e) => {
                setCheckIn(e.target.value);
                if (e.target.value >= checkOut) setCheckOut(addDaysISO(e.target.value, 2));
              }}
            />
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Départ</span>
            <input
              type="date"
              className="field bg-white"
              min={addDaysISO(checkIn, 1)}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Voyageurs</span>
            <select
              className="field bg-white"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn btn-dark self-end" disabled={loading}>
            {loading ? <Spinner /> : <Search size={14} />} Vérifier
          </button>
        </form>
      </div>

      {error && <ErrorNote message={error} />}

      {data && (
        <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <div className="admin-card p-5">
              <p className="label">Chambres disponibles</p>
              <p className="mt-3 font-display text-4xl">{available}</p>
              <p className="mt-1 text-[11px] text-ash">sur {total} chambres vendables</p>
            </div>
            <div className="admin-card p-5">
              <p className="label">Taux d’occupation prévu</p>
              <p className="mt-3 font-display text-4xl">{rate}%</p>
              <div className="mt-2 h-1.5 bg-ink/8">
                <div className="h-1.5 bg-brass" style={{ width: `${rate}%` }} />
              </div>
            </div>
            <div className="admin-card p-5">
              <p className="label">Période</p>
              <p className="mt-3 font-display text-2xl leading-tight">
                {data.nights} nuit{data.nights > 1 ? 's' : ''}
              </p>
              <p className="mt-1 text-[11px] text-ash">
                {longDate(data.checkIn)} → {longDate(data.checkOut)}
              </p>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {[
              ['all', `Toutes (${total})`],
              ['available', `Disponibles (${available})`],
              ['unavailable', `Indisponibles (${total - available})`],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key as typeof tab)}
                className={`pill transition ${
                  tab === key ? 'border-ink bg-ink text-paper' : 'bg-white hover:border-ink/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="admin-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Chambre</th>
                    <th>Catégorie</th>
                    <th>Capacité</th>
                    <th>Tarif / nuit</th>
                    <th>Disponibilité</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((room) => (
                    <Row key={room.id} room={room} checkIn={checkIn} checkOut={checkOut} guests={guests} />
                  ))}
                </tbody>
              </table>
            </div>
            {!list.length && (
              <p className="py-12 text-center text-sm text-ash">
                Aucune chambre dans cette catégorie de filtre.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Row({
  room,
  checkIn,
  checkOut,
  guests,
}: {
  room: AvailabilityRoom;
  checkIn: string;
  checkOut: string;
  guests: string;
}) {
  return (
    <tr>
      <td>
        <div className="flex items-center gap-3">
          <img
            src={room.photos[0] ?? room.category.image}
            alt=""
            className="h-10 w-14 object-cover"
          />
          <div>
            <p className="font-semibold">
              {room.number} — {room.name}
            </p>
            <p className="text-[10px] text-ash">{room.size} m² · {room.bed}</p>
          </div>
        </div>
      </td>
      <td className="text-[12px]">{room.category.name}</td>
      <td className="text-[12px]">{room.capacity} pers.</td>
      <td className="font-semibold">{money(room.pricePerNight)}</td>
      <td>
        <div className="flex flex-col gap-1">
          <span
            className={`inline-flex w-fit items-center gap-1.5 border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${
              room.available
                ? 'border-sea/25 bg-sea/8 text-sea'
                : 'border-terracotta/25 bg-terracotta/5 text-terracotta'
            }`}
          >
            {room.available ? <Check size={11} /> : <X size={11} />}
            {room.available ? 'Disponible' : 'Indisponible'}
          </span>
          {!room.available && (
            <span className="text-[10px] text-ash">
              {room.reason}
              {room.conflicts.length > 0 && ` · ${room.conflicts.length} séjour(s)`}
            </span>
          )}
        </div>
      </td>
      <td className="text-right">
        {room.available ? (
          <Link
            to={`/hotel/admin/reservations?new=1&roomId=${room.id}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${guests}`}
            className="inline-flex items-center gap-1.5 border border-ink/15 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[0.1em] transition hover:border-ink hover:bg-ink hover:text-paper"
          >
            Réserver <ArrowUpRight size={11} />
          </Link>
        ) : (
          <span className="text-[10px] text-ash">—</span>
        )}
      </td>
    </tr>
  );
}
