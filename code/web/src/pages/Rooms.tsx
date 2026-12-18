import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, Search, SlidersHorizontal, Users } from 'lucide-react';
import { api } from '../lib/api';
import type { Availability, AvailabilityRoom, Category, Room } from '../lib/types';
import { addDaysISO, longDate, money, todayISO } from '../lib/format';
import { RoomCard } from '../components/RoomCard';
import { ErrorNote } from '../components/ui';
import { Reveal } from '../components/Reveal';

export function Rooms() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    category: params.get('category') ?? 'all',
    checkIn: params.get('checkIn') ?? '',
    checkOut: params.get('checkOut') ?? '',
    guests: params.get('guests') ?? '2',
  });

  const load = useCallback(
    async (f: typeof filters) => {
      setLoading(true);
      setError('');
      try {
        const [cats, rs] = await Promise.all([
          api.get<Category[]>('/rooms/categories'),
          api.get<Room[]>('/rooms'),
        ]);
        setCategories(cats);
        setRooms(rs);

        if (f.checkIn && f.checkOut && f.checkOut > f.checkIn) {
          const av = await api.get<Availability>(
            `/availability?checkIn=${f.checkIn}&checkOut=${f.checkOut}&guests=${f.guests || 1}`,
          );
          setAvailability(av);
        } else {
          setAvailability(null);
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const f = {
      category: params.get('category') ?? 'all',
      checkIn: params.get('checkIn') ?? '',
      checkOut: params.get('checkOut') ?? '',
      guests: params.get('guests') ?? '2',
    };
    setFilters(f);
    load(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const apply = (next: Partial<typeof filters>) => {
    const f = { ...filters, ...next };
    setFilters(f);
    const p = new URLSearchParams();
    if (f.category !== 'all') p.set('category', f.category);
    if (f.checkIn) p.set('checkIn', f.checkIn);
    if (f.checkOut) p.set('checkOut', f.checkOut);
    p.set('guests', f.guests);
    setParams(p);
  };

  const list = useMemo(() => {
    const source: (Room | AvailabilityRoom)[] = availability ? availability.rooms : rooms;
    return source
      .filter((r) => filters.category === 'all' || r.category?.slug === filters.category)
      .sort((a, b) => {
        if (availability) {
          const aa = (a as AvailabilityRoom).available ? 0 : 1;
          const bb = (b as AvailabilityRoom).available ? 0 : 1;
          if (aa !== bb) return aa - bb;
        }
        return a.pricePerNight - b.pricePerNight;
      });
  }, [availability, rooms, filters.category]);

  const availableCount = availability
    ? availability.rooms.filter((r) => r.available).length
    : null;

  const query = new URLSearchParams();
  if (filters.checkIn) query.set('checkIn', filters.checkIn);
  if (filters.checkOut) query.set('checkOut', filters.checkOut);
  query.set('adults', filters.guests);

  return (
    <div className="min-h-screen bg-ivory pb-24 pt-[76px]">
      <header className="border-b border-ink/10 bg-paper">
        <div className="container-x py-14">
          <p className="label mb-4">01 — Chambres & suites</p>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h1 className="max-w-2xl font-display text-[clamp(2.6rem,5vw,4.5rem)] leading-[0.95]">
              Dormir ici,
              <br />
              <em className="italic text-brass">c’est déjà voyager.</em>
            </h1>
            <p className="max-w-sm pb-2 text-sm leading-relaxed text-ash">
              Chaque chambre possède sa propre lumière, sa terrasse et son caractère.
              Choisissez celle qui vous ressemble — nous nous occupons du reste.
            </p>
          </div>
        </div>
      </header>

      <div className="container-x">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply({ checkIn: filters.checkIn, checkOut: filters.checkOut });
          }}
          className="relative z-10 -mt-1 grid gap-0 border-b border-ink/10 bg-paper shadow-[0_20px_40px_-30px_rgba(20,17,15,0.4)] sm:grid-cols-2 lg:grid-cols-[1.1fr_1fr_1fr_0.7fr_auto]"
        >
          <div className="border-b border-ink/10 px-5 py-4 sm:border-b-0 sm:border-r">
            <span className="label mb-1 flex items-center gap-1.5 text-[9px]">
              <CalendarDays size={11} /> Arrivée
            </span>
            <input
              type="date"
              value={filters.checkIn}
              min={todayISO()}
              onChange={(e) => {
                const checkIn = e.target.value;
                setFilters((f) => ({
                  ...f,
                  checkIn,
                  checkOut:
                    f.checkOut <= checkIn ? addDaysISO(checkIn, 2) : f.checkOut,
                }));
              }}
              className="w-full border-none bg-transparent p-0 font-display text-lg outline-none"
            />
          </div>
          <div className="border-b border-ink/10 px-5 py-4 sm:border-r lg:border-b-0">
            <span className="label mb-1 flex items-center gap-1.5 text-[9px]">
              <CalendarDays size={11} /> Départ
            </span>
            <input
              type="date"
              value={filters.checkOut}
              min={filters.checkIn ? addDaysISO(filters.checkIn, 1) : todayISO()}
              onChange={(e) => setFilters((f) => ({ ...f, checkOut: e.target.value }))}
              className="w-full border-none bg-transparent p-0 font-display text-lg outline-none"
            />
          </div>
          <div className="border-b border-ink/10 px-5 py-4 sm:border-r lg:border-b-0">
            <span className="label mb-1 flex items-center gap-1.5 text-[9px]">
              <Users size={11} /> Voyageurs
            </span>
            <select
              value={filters.guests}
              onChange={(e) => setFilters((f) => ({ ...f, guests: e.target.value }))}
              className="w-full cursor-pointer border-none bg-transparent p-0 font-display text-lg outline-none"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n > 1 ? 'personnes' : 'personne'}
                </option>
              ))}
            </select>
          </div>
          <div className="border-b border-ink/10 px-5 py-4 sm:border-r lg:border-b-0">
            <span className="label mb-1 flex items-center gap-1.5 text-[9px]">
              <SlidersHorizontal size={11} /> Catégorie
            </span>
            <select
              value={filters.category}
              onChange={(e) => apply({ category: e.target.value })}
              className="w-full cursor-pointer border-none bg-transparent font-display text-lg outline-none"
            >
              <option value="all">Toutes</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn btn-dark m-2 sm:m-3 lg:my-3 lg:ml-2">
            <Search size={14} /> Rechercher
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 py-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => apply({ category: 'all' })}
              className={`pill transition ${
                filters.category === 'all'
                  ? 'border-ink bg-ink text-paper'
                  : 'hover:border-ink/40'
              }`}
            >
              Toutes
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => apply({ category: c.slug })}
                className={`pill transition ${
                  filters.category === c.slug
                    ? 'border-ink bg-ink text-paper'
                    : 'hover:border-ink/40'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
          <div className="text-[11px] uppercase tracking-[0.14em] text-ash">
            {loading ? (
              'Recherche…'
            ) : availability ? (
              <>
                <span className="text-ink">{availableCount} disponibles</span> ·{' '}
                {availability.nights} nuit{availability.nights > 1 ? 's' : ''} ·{' '}
                {longDate(availability.checkIn)}
              </>
            ) : (
              `${list.length} chambres & suites`
            )}
          </div>
        </div>

        {availability && (
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 border border-brass/25 bg-brass/5 px-4 py-3 text-[11px] text-[#7d6135]">
            <span className="font-semibold uppercase tracking-[0.12em]">Votre recherche</span>
            <span>
              {longDate(availability.checkIn)} → {longDate(availability.checkOut)}
            </span>
            <span>{availability.nights} nuit(s)</span>
            <span>{filters.guests} voyageur(s)</span>
            <span className="ml-auto hidden sm:block">
              Tarifs TTC, petit-déjeuner inclus.
            </span>
          </div>
        )}

        {error && <div className="mt-8"><ErrorNote message={error} onRetry={() => load(filters)} /></div>}

        <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i}>
                  <div className="skeleton aspect-[4/3]" />
                  <div className="skeleton mt-4 h-3 w-24" />
                  <div className="skeleton mt-3 h-6 w-40" />
                  <div className="skeleton mt-3 h-3 w-52" />
                </div>
              ))
            : list.map((room, i) => (
                <Reveal key={room.id} delay={Math.min(i * 0.04, 0.2)}>
                  <RoomCard
                    room={room}
                    availability={availability ? (room as AvailabilityRoom) : undefined}
                    query={query.toString()}
                  />
                </Reveal>
              ))}
        </div>

        {!loading && !list.length && (
          <div className="py-24 text-center">
            <p className="font-display text-3xl">Aucune chambre sur ces dates.</p>
            <p className="mx-auto mt-3 max-w-md text-sm text-ash">
              Essayez de décaler votre séjour de quelques jours ou de réduire le nombre
              de voyageurs — la maison a peut-être une autre porte à vous ouvrir.
            </p>
            <button
              type="button"
              onClick={() => {
                const d = todayISO();
                apply({
                  checkIn: addDaysISO(d, 7),
                  checkOut: addDaysISO(d, 10),
                  guests: '2',
                  category: 'all',
                });
              }}
              className="btn btn-dark mt-7"
            >
              Voir les prochaines disponibilités
            </button>
          </div>
        )}

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-ink/10 pt-6 text-[11px] text-ash sm:flex-row sm:items-center">
          <span>
            Tarifs par nuit, pour deux personnes. Taxe de séjour et petit-déjeuner inclus.
          </span>
          <span>Annulation gratuite jusqu’à 72 h avant l’arrivée.</span>
        </div>
      </div>
    </div>
  );
}
