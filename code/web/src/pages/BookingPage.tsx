import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, Check, Lock, Users } from 'lucide-react';
import { api } from '../lib/api';
import type { Booking, Room } from '../lib/types';
import { longDate, money, nights, shortDate, todayISO } from '../lib/format';
import { ErrorNote, Field, PageLoader, Spinner } from '../components/ui';

export function BookingPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const roomId = params.get('roomId') ?? '';
  const checkIn = params.get('checkIn') ?? '';
  const checkOut = params.get('checkOut') ?? '';
  const initialAdults = Math.min(Math.max(Number(params.get('adults') ?? 2) || 2, 1), 5);

  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [adults, setAdults] = useState(initialAdults);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    country: 'France',
    children: 0,
    notes: '',
  });

  useEffect(() => {
    if (!roomId) {
      setLoading(false);
      return;
    }
    api
      .get<Room>(`/rooms/${roomId}`)
      .then(setRoom)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [roomId]);

  const stay = useMemo(
    () => (checkIn && checkOut ? nights(checkIn, checkOut) : 0),
    [checkIn, checkOut],
  );
  const total = room && stay > 0 ? room.pricePerNight * stay : 0;

  const validDates = checkIn && checkOut && checkOut > checkIn && checkIn >= todayISO();

  if (loading) return <div className="pt-24"><PageLoader label="Préparation de votre séjour" /></div>;

  if (!room || !validDates) {
    return (
      <div className="container-x flex min-h-[70vh] flex-col items-center justify-center pt-20 text-center">
        <p className="label mb-3">Réservation</p>
        <h1 className="font-display text-4xl">Il manque quelques détails.</h1>
        <p className="mt-3 max-w-md text-sm text-ash">
          Choisissez d’abord une chambre et des dates valides pour poursuivre la réservation.
        </p>
        <Link to="/chambres" className="btn btn-dark mt-8">
          Choisir une chambre <ArrowRight size={14} />
        </Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accepted) {
      setError('Merci d’accepter les conditions de séjour.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const booking = await api.post<Booking>('/bookings/public', {
        roomId: room.id,
        checkIn,
        checkOut,
        adults,
        children: Number(form.children),
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        country: form.country,
        notes: form.notes.trim(),
      });
      navigate('/confirmation', { state: { booking } });
    } catch (err) {
      setError((err as Error).message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-ivory pb-20 pt-[76px]">
      <div className="container-x py-6">
        <Link
          to={`/chambres/${room.id}?checkIn=${checkIn}&checkOut=${checkOut}&adults=${adults}`}
          className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-ash hover:text-ink"
        >
          <ArrowLeft size={13} /> Retour à la chambre
        </Link>
      </div>

      <div className="container-x grid gap-0 overflow-hidden border border-ink/10 bg-paper shadow-lift lg:grid-cols-[0.9fr_1.1fr]">
        {/* Summary */}
        <aside className="relative flex flex-col bg-night text-paper">
          <div className="relative aspect-[16/10] overflow-hidden lg:aspect-[16/11]">
            <img
              src={room.photos[0] ?? room.category.image}
              alt={room.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-night via-night/10 to-transparent" />
          </div>
          <div className="flex flex-1 flex-col p-6 sm:p-8">
            <p className="label label-light mb-2">Votre séjour</p>
            <h1 className="font-display text-3xl">{room.name}</h1>
            <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-paper/45">
              {room.category.name} · Chambre {room.number}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-4 border-y border-paper/12 py-5">
              <div>
                <p className="label label-light mb-1 text-[9px]">Arrivée</p>
                <p className="font-display text-lg">{shortDate(checkIn)}</p>
                <p className="mt-0.5 text-[10px] text-paper/40">dès 14 h 00</p>
              </div>
              <div>
                <p className="label label-light mb-1 text-[9px]">Départ</p>
                <p className="font-display text-lg">{shortDate(checkOut)}</p>
                <p className="mt-0.5 text-[10px] text-paper/40">avant 12 h 00</p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 text-[13px] text-paper/60">
              <p className="flex items-center gap-2.5">
                <CalendarDays size={14} className="text-brass" /> {stay} nuit{stay > 1 ? 's' : ''}
              </p>
              <p className="flex items-center gap-2.5">
                <Users size={14} className="text-brass" /> {adults} adulte{adults > 1 ? 's' : ''}
                {Number(form.children) > 0 && ` · ${form.children} enfant(s)`}
              </p>
              <p className="flex items-center gap-2.5">
                <Check size={14} className="text-brass" /> Petit-déjeuner et taxes inclus
              </p>
            </div>

            <div className="mt-auto pt-8">
              <div className="flex items-baseline justify-between border-t border-paper/15 pt-4">
                <span className="text-[11px] uppercase tracking-[0.16em] text-paper/45">
                  Total du séjour
                </span>
                <span className="font-display text-3xl">{money(total)}</span>
              </div>
              <p className="mt-2 text-[10px] text-paper/35">
                Aucun prépaiement aujourd’hui. Le solde est réglé sur place.
              </p>
            </div>
          </div>
        </aside>

        {/* Form */}
        <div className="p-6 sm:p-10">
          <div className="mb-8 flex items-center gap-4 border-b border-ink/10 pb-5">
            <div>
              <p className="label mb-1">Étape 2 sur 3</p>
              <h2 className="font-display text-3xl">Vos coordonnées</h2>
            </div>
            <Lock size={16} className="ml-auto text-ash" />
          </div>

          {error && (
            <div className="mb-6">
              <ErrorNote message={error} />
            </div>
          )}

          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Prénom *">
                <input
                  required
                  className="field"
                  autoComplete="given-name"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  placeholder="Aminata"
                />
              </Field>
              <Field label="Nom *">
                <input
                  required
                  className="field"
                  autoComplete="family-name"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  placeholder="Diallo"
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="E-mail *">
                <input
                  required
                  type="email"
                  className="field"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="vous@exemple.com"
                />
              </Field>
              <Field label="Téléphone">
                <input
                  className="field"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+229 97 000 00 00"
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Pays de résidence">
                <input
                  className="field"
                  autoComplete="country-name"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                />
              </Field>
              <Field label="Adultes" hint={`Capacité : ${room.capacity} personnes`}>
                <select
                  className="field"
                  value={adults}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setAdults(next);
                    setForm((f) => ({
                      ...f,
                      children: Math.min(Number(f.children), Math.max(0, room.capacity - next)),
                    }));
                  }}
                >
                  {Array.from({ length: room.capacity }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {n > 1 ? 'adultes' : 'adulte'}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Enfants">
                <select
                  className="field"
                  value={form.children}
                  onChange={(e) => setForm({ ...form, children: Number(e.target.value) })}
                >
                  {Array.from({ length: Math.max(0, room.capacity - adults) + 1 }, (_, i) => i).map(
                    (n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ),
                  )}
                </select>
              </Field>
            </div>

            <Field label="Demandes particulières" hint="Allergies, heure d’arrivée, occasion spéciale…">
              <textarea
                className="field"
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Dites-nous tout ce qui rendrait votre séjour plus doux."
              />
            </Field>

            <label className="flex cursor-pointer items-start gap-3 text-[12px] leading-relaxed text-ash">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#10241E]"
              />
              <span>
                J’accepte les conditions de séjour et la politique d’annulation (gratuite
                jusqu’à 72 h avant l’arrivée). Mes données servent uniquement à gérer ma
                réservation.
              </span>
            </label>

            <div className="flex flex-col gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[11px] text-ash">
                Arrivée le {longDate(checkIn)} · {stay} nuit{stay > 1 ? 's' : ''}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-dark disabled:opacity-50"
              >
                {submitting ? <Spinner /> : null}
                Confirmer la réservation <ArrowRight size={14} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
