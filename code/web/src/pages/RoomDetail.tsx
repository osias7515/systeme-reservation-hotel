import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DayPicker, type DateRange } from 'react-day-picker';
import { fr } from 'date-fns/locale';
import { addDays, format, parseISO } from 'date-fns';
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Check,
  Maximize,
  Users,
  Wifi,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Availability, AvailabilityRoom, Room } from '../lib/types';
import { addDaysISO, money, nights, shortDate, todayISO } from '../lib/format';
import { ErrorNote, PageLoader } from '../components/ui';
import { Reveal } from '../components/Reveal';
import { RoomCard } from '../components/RoomCard';

export function RoomDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [room, setRoom] = useState<Room | null>(null);
  const [siblings, setSiblings] = useState<Room[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState(0);

  const start = params.get('checkIn') || addDaysISO(todayISO(), 7);
  const end = params.get('checkOut') || addDaysISO(start, 2);
  const [range, setRange] = useState<DateRange | undefined>({
    from: parseISO(start),
    to: parseISO(end),
  });
  const [guests, setGuests] = useState(Number(params.get('adults') ?? 2));
  const [check, setCheck] = useState<{ loading: boolean; room?: AvailabilityRoom }>({
    loading: false,
  });

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<Room>(`/rooms/${id}`)
      .then(async (r) => {
        setRoom(r);
        setPhoto(0);
        const all = await api.get<Room[]>('/rooms');
        setSiblings(all.filter((x) => x.category.id === r.category.id && x.id !== r.id).slice(0, 3));
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const checkIn = range?.from ? format(range.from, 'yyyy-MM-dd') : '';
  const checkOut = range?.to ? format(range.to, 'yyyy-MM-dd') : '';
  const stays = checkIn && checkOut ? nights(checkIn, checkOut) : 0;

  useEffect(() => {
    if (!room || !checkIn || !checkOut || checkOut <= checkIn) {
      setCheck({ loading: false });
      return;
    }
    let alive = true;
    setCheck({ loading: true });
    const timer = window.setTimeout(() => {
      api
        .get<Availability>(
          `/availability?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`,
        )
        .then((res) => {
          if (!alive) return;
          setCheck({
            loading: false,
            room: res.rooms.find((r) => r.id === room.id),
          });
        })
        .catch(() => alive && setCheck({ loading: false }));
    }, 280);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [room, checkIn, checkOut, guests]);

  const total = useMemo(
    () => (room && stays > 0 ? room.pricePerNight * stays : 0),
    [room, stays],
  );

  if (loading) return <div className="pt-20"><PageLoader label="Ouverture de la chambre" /></div>;
  if (error || !room)
    return (
      <div className="container-x pb-24 pt-32">
        <ErrorNote message={error || 'Chambre introuvable.'} />
        <Link to="/chambres" className="btn btn-ghost mt-6">
          <ArrowLeft size={14} /> Retour aux chambres
        </Link>
      </div>
    );

  const photos = room.photos?.length ? room.photos : [room.category.image];
  const available = check.room?.available;
  const canBook = available && stays > 0 && guests <= room.capacity;

  return (
    <div className="min-h-screen bg-ivory pb-24 pt-[76px]">
      <div className="container-x py-6">
        <Link
          to={`/chambres?${params.toString()}`}
          className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-ash transition hover:text-ink"
        >
          <ArrowLeft size={13} /> Toutes les chambres
        </Link>
      </div>

      <div className="container-x grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        <div>
          <div className="relative aspect-[16/11] overflow-hidden bg-sand">
            <img
              key={photos[photo]}
              src={photos[photo]}
              alt={room.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute bottom-4 left-4 border border-paper/30 bg-night/55 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-paper backdrop-blur">
              {room.category.name}
            </div>
          </div>
          {photos.length > 1 && (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {photos.map((p, i) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPhoto(i)}
                  className={`relative aspect-[4/3] overflow-hidden transition ${
                    i === photo ? 'ring-1 ring-ink ring-offset-2 ring-offset-ivory' : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={p} alt={`${room.name} ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-10">
            <p className="label mb-3">Chambre {room.number}</p>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h1 className="font-display text-[clamp(2.4rem,4vw,3.6rem)] leading-none">{room.name}</h1>
              <p className="font-display text-2xl">
                {money(room.pricePerNight)}
                <span className="ml-1 font-sans text-[10px] uppercase tracking-[0.14em] text-ash">
                  / nuit
                </span>
              </p>
            </div>
            <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-ash">{room.description}</p>

            <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden border border-ink/10 bg-ink/10 sm:grid-cols-4">
              {[
                { icon: Users, label: `${room.capacity} personnes` },
                { icon: Maximize, label: `${room.size} m²` },
                { icon: BedDouble, label: room.bed },
                { icon: Bath, label: 'Salle de bain privée' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-3 bg-paper px-4 py-5">
                  <item.icon size={16} className="shrink-0 text-brass" />
                  <span className="text-[11px] leading-snug text-ink/75">{item.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-10 grid gap-10 border-t border-ink/10 pt-8 sm:grid-cols-2">
              <div>
                <h2 className="font-display text-2xl">Dans la chambre</h2>
                <ul className="mt-4 space-y-2.5">
                  {room.amenities.map((a) => (
                    <li key={a} className="flex items-center gap-3 text-[13px] text-ash">
                      <Check size={13} className="text-brass" /> {a}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="font-display text-2xl">Bon à savoir</h2>
                <div className="mt-4 space-y-3 text-[13px] leading-relaxed text-ash">
                  <p className="flex gap-3"><Wifi size={14} className="mt-0.5 shrink-0 text-brass" /> Wi-Fi fibre, arrivée dès 14 h, départ avant 12 h.</p>
                  <p className="flex gap-3"><Check size={14} className="mt-0.5 shrink-0 text-brass" /> Petit-déjeuner servi sur la terrasse, inclus.</p>
                  <p className="flex gap-3"><Check size={14} className="mt-0.5 shrink-0 text-brass" /> Annulation gratuite jusqu’à 72 h avant l’arrivée.</p>
                  <p className="flex gap-3"><Check size={14} className="mt-0.5 shrink-0 text-brass" /> Enfants bienvenus, lit d’appoint sur demande.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Booking panel */}
        <aside className="lg:sticky lg:top-[100px] lg:self-start">
          <div className="border border-ink/12 bg-paper p-5 shadow-lift">
            <div className="flex items-baseline justify-between border-b border-ink/10 pb-4">
              <div>
                <p className="label mb-1">Réservation directe</p>
                <p className="font-display text-xl">Votre séjour</p>
              </div>
              <p className="text-right">
                <span className="font-display text-2xl">{money(room.pricePerNight)}</span>
                <span className="block text-[9px] uppercase tracking-[0.14em] text-ash">par nuit</span>
              </p>
            </div>

            <div className="py-3" data-lenis-prevent>
              <DayPicker
                mode="range"
                locale={fr}
                weekStartsOn={1}
                numberOfMonths={1}
                selected={range}
                min={1}
                disabled={{ before: new Date() }}
                onSelect={(next) => setRange(next)}
                className="mx-auto"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 border-y border-ink/10 py-4">
              <div>
                <p className="label text-[9px]">Arrivée</p>
                <p className="mt-1 font-display text-base">
                  {checkIn ? shortDate(checkIn) : '—'}
                </p>
              </div>
              <div>
                <p className="label text-[9px]">Départ</p>
                <p className="mt-1 font-display text-base">
                  {checkOut ? shortDate(checkOut) : '—'}
                </p>
              </div>
            </div>

            <div className="py-4">
              <label className="label mb-1.5 block text-[9px]">Voyageurs</label>
              <select
                value={guests}
                onChange={(e) => setGuests(Number(e.target.value))}
                className="field font-display"
              >
                {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} {n > 1 ? 'personnes' : 'personne'}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 border-t border-ink/10 py-4 text-[13px]">
              <div className="flex justify-between text-ash">
                <span>
                  {stays > 0 ? `${money(room.pricePerNight)} × ${stays} nuit${stays > 1 ? 's' : ''}` : 'Sélectionnez vos dates'}
                </span>
                <span>{total ? money(total) : '—'}</span>
              </div>
              <div className="flex justify-between text-ash">
                <span>Petit-déjeuner & taxes</span>
                <span>Inclus</span>
              </div>
              <div className="flex justify-between border-t border-ink/10 pt-2 font-display text-lg">
                <span>Total</span>
                <span>{total ? money(total) : '—'}</span>
              </div>
            </div>

            {check.loading && (
              <p className="mb-3 text-center text-[10px] uppercase tracking-[0.16em] text-ash">
                Vérification des disponibilités…
              </p>
            )}
            {!check.loading && check.room && !check.room.available && (
              <p className="mb-3 border border-terracotta/25 bg-terracotta/5 px-3 py-2 text-[11px] text-terracotta">
                {check.room.reason ?? 'Indisponible sur ces dates.'}
              </p>
            )}
            {!check.loading && check.room?.available && (
              <p className="mb-3 flex items-center gap-2 text-[11px] text-sea">
                <span className="h-1.5 w-1.5 rounded-full bg-sea" /> Disponible — dernière
                chambre de cette catégorie.
              </p>
            )}

            <button
              type="button"
              disabled={!canBook || check.loading}
              onClick={() =>
                navigate(
                  `/reserver?roomId=${room.id}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${guests}`,
                )
              }
              className="btn btn-dark w-full disabled:cursor-not-allowed disabled:opacity-40"
            >
              Réserver ce séjour <ArrowRight size={14} />
            </button>
            <p className="mt-3 text-center text-[10px] text-ash">
              Aucun prépaiement · Annulation gratuite jusqu’à 72 h
            </p>
          </div>

          <div className="mt-4 flex items-center gap-3 border border-ink/10 bg-ivory px-4 py-3 text-[11px] text-ash">
            <span className="flex h-8 w-8 items-center justify-center border border-brass/40 font-display text-[10px] text-brass">
              MA
            </span>
            Une question ? Appelez le +229 21 30 12 40, nous répondons en français et en anglais.
          </div>
        </aside>
      </div>

      {siblings.length > 0 && (
        <section className="container-x mt-20 border-t border-ink/10 pt-10">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="label mb-3">Dans la même collection</p>
              <h2 className="font-display text-3xl">Autres {room.category.name.toLowerCase()}</h2>
            </div>
            <Link to={`/chambres?category=${room.category.slug}`} className="btn btn-ghost hidden sm:inline-flex">
              Voir la collection <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {siblings.map((r, i) => (
              <Reveal key={r.id} delay={i * 0.05}>
                <RoomCard room={r} />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
