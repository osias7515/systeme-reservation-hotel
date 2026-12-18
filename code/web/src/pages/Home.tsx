import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Compass,
  Sparkles,
  UtensilsCrossed,
  Waves,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Category, Room } from '../lib/types';
import { addDaysISO, money, todayISO } from '../lib/format';
import { Reveal, RevealImage } from '../components/Reveal';
import { Marquee } from '../components/Marquee';
import { ErrorNote } from '../components/ui';

const HERO =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=2400&q=85';
const MAISON =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=85';
const EXPERIENCE =
  'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1400&q=85';
const CTA =
  'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=2200&q=85';

export function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState('');
  const heroRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '16%']);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.06]);

  useEffect(() => {
    Promise.all([
      api.get<Category[]>('/rooms/categories'),
      api.get<Room[]>('/rooms'),
    ])
      .then(([cats, rs]) => {
        setCategories(cats);
        setRooms(rs);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      {/* ---------------- HERO ---------------- */}
      <section ref={heroRef} className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-night text-paper">
        <motion.img
          src={HERO}
          alt="Piscine du ReHo au crépuscule"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ y: heroY, scale: heroScale }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-night/65 via-night/20 to-night/85" />
        <div className="absolute inset-0 bg-gradient-to-r from-night/45 to-transparent" />

        <div className="relative container-x flex flex-1 flex-col justify-center pb-16 pt-28">
          <motion.p
            className="label label-light mb-6 flex items-center gap-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.7 }}
          >
            <span className="h-px w-10 bg-brass" /> Cotonou · Bénin · Depuis 2018
          </motion.p>

          <h1 className="max-w-5xl font-display text-[clamp(2.9rem,7vw,6.6rem)] leading-[0.92] tracking-[-0.03em]">
            {['L’Atlantique,', 'à hauteur', 'de vos '].map((line, i) => (
              <span key={line} className="block overflow-hidden">
                <motion.span
                  className="block"
                  initial={{ y: reduce ? 0 : '110%' }}
                  animate={{ y: 0 }}
                  transition={{ delay: 0.15 + i * 0.1, duration: 1, ease: [0.22, 1, 0.36, 1] }}
                >
                  {line}
                  {i === 2 && <em className="font-light italic text-brass">rêves.</em>}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            className="mt-7 max-w-md text-[15px] leading-relaxed text-paper/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7, duration: 1 }}
          >
            Douze chambres, quatre villas et un jardin suspendu entre la ville et
            l’océan. Une maison de famille devenue refuge, où le temps se mesure à la
            marée.
          </motion.p>

          <motion.div
            className="mt-9 flex flex-wrap items-center gap-4"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.8 }}
          >
            <Link to="/chambres" className="btn btn-light">
              Découvrir les chambres <ArrowUpRight size={14} />
            </Link>
            <a href="#maison" className="btn btn-outline-light">
              La maison <ArrowDown size={14} />
            </a>
          </motion.div>
        </div>

        <div className="relative container-x pb-10">
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="border border-paper/20 bg-paper/95 p-2 text-ink shadow-panel backdrop-blur-md"
          >
            <AvailabilityBar />
          </motion.div>
          <div className="mt-6 hidden items-center justify-between text-[9px] uppercase tracking-[0.28em] text-paper/40 md:flex">
            <span>06.º 21′ N — 02.º 25′ E</span>
            <span className="flex items-center gap-3">
              Défiler <span className="h-px w-10 bg-paper/30" />
            </span>
          </div>
        </div>
      </section>

      <Marquee />

      {/* ---------------- MAISON ---------------- */}
      <section id="maison" className="container-x py-24 sm:py-32">
        {error && (
          <div className="mb-10">
            <ErrorNote message={error} />
          </div>
        )}
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <RevealImage
            src={MAISON}
            alt="Suite Jardin du ReHo"
            className="aspect-[4/5] lg:col-span-5"
          />
          <div className="lg:col-span-6 lg:col-start-7">
            <Reveal>
              <p className="label mb-5 flex items-center gap-3">
                <span className="h-px w-8 bg-brass" /> La maison
              </p>
              <h2 className="max-w-xl font-display text-[clamp(2.2rem,4vw,3.8rem)] leading-[1.02]">
                Le luxe, ici, est une affaire de <em className="italic text-terracotta">lumière</em>.
              </h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="mt-7 max-w-lg text-[15px] leading-relaxed text-ash">
                ReHo est une maison de bord de mer, à Cotonou, repensée comme une
                adresse de famille. Pas de marbre clinquant ni de lobby immense : des
                couloirs frais, du bois patiné par le sel, des rideaux qui bougent avec
                l’alizé et une équipe qui connaît votre prénom dès le deuxième jour.
              </p>
              <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ash">
                Chaque chambre a été dessinée par un artisan local. Chaque assiette vient
                du marché Dantokpa. Le reste, c’est l’océan qui s’en occupe.
              </p>
            </Reveal>
            <Reveal delay={0.14}>
              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-ink/10 pt-7">
                {[
                  ['12', 'chambres & suites'],
                  ['04', 'villas privées'],
                  ['1,2', 'hectare de jardins'],
                ].map(([n, l]) => (
                  <div key={l}>
                    <p className="font-display text-4xl text-night">{n}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-ash">{l}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- CHAMBRES ---------------- */}
      <section className="container-x pb-24 sm:pb-32">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6 border-t border-ink/10 pt-10">
          <Reveal>
            <p className="label mb-4">01 — Chambres & suites</p>
            <h2 className="font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-none">
              Trois façons de dormir
              <br />
              <em className="italic text-brass">face au large.</em>
            </h2>
          </Reveal>
          <Link to="/chambres" className="btn btn-ghost">
            Toutes les chambres <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {(categories.length ? categories : skeletonCats).map((cat, i) => {
            const catRooms = rooms.filter((r) => r.category?.slug === cat.slug);
            const from = catRooms.length
              ? Math.min(...catRooms.map((r) => r.pricePerNight))
              : 0;
            return (
              <Reveal key={cat.id ?? i} delay={i * 0.07}>
                <Link
                  to={`/chambres?category=${cat.slug}`}
                  className="group relative block aspect-[3/4] overflow-hidden bg-sand"
                >
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-paper">
                    <p className="mb-2 text-[9px] uppercase tracking-[0.25em] text-paper/55">
                      {String(i + 1).padStart(2, '0')} — {catRooms.length || 4} chambres
                    </p>
                    <h3 className="font-display text-3xl">{cat.name}</h3>
                    <p className="mt-2 line-clamp-2 max-w-xs text-[13px] leading-relaxed text-paper/65">
                      {cat.description}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t border-paper/20 pt-4">
                      <span className="text-[11px] uppercase tracking-[0.14em] text-paper/70">
                        {from ? `Dès ${money(from)} / nuit` : 'Sur demande'}
                      </span>
                      <ArrowUpRight size={17} className="text-brass" />
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ---------------- EXPERIENCES ---------------- */}
      <section id="experiences" className="bg-night py-24 text-paper sm:py-32">
        <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-20">
          <div className="lg:col-span-7">
            <Reveal>
              <p className="label label-light mb-5 flex items-center gap-3">
                <span className="h-px w-8 bg-brass" /> 02 — Expériences
              </p>
              <h2 className="max-w-2xl font-display text-[clamp(2.2rem,4.2vw,4rem)] leading-[1.02]">
                Les journées passent lentement.
                <br />
                <em className="italic text-brass">C’est voulu.</em>
              </h2>
            </Reveal>

            <div className="mt-12 border-t border-paper/12">
              {[
                {
                  icon: Waves,
                  n: '01',
                  title: 'L’Océan',
                  text: 'Accès privé à la plage, paddle au lever du jour, cabanes de toile et serviettes chaudes. Le temps d’un bain, le monde attend.',
                },
                {
                  icon: UtensilsCrossed,
                  n: '02',
                  title: 'La Table de ReHo',
                  text: 'Une carte courte qui change chaque matin selon la pêche et le marché. Poissons grillés, agrumes, piment doux, vins nature.',
                },
                {
                  icon: Sparkles,
                  n: '03',
                  title: 'Le Spa',
                  text: 'Soins aux huiles de baobab, hammam de pierre et massages à l’ombre des filaos. Réservé aux pensionnaires, sur rendez-vous.',
                },
              ].map((item, i) => (
                <Reveal key={item.title} delay={i * 0.06}>
                  <div className="group flex gap-5 border-b border-paper/12 py-7 sm:gap-8">
                    <span className="pt-1 text-[10px] tracking-[0.2em] text-brass">{item.n}</span>
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <item.icon size={16} className="text-paper/45" />
                        <h3 className="font-display text-2xl">{item.title}</h3>
                      </div>
                      <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-paper/55">
                        {item.text}
                      </p>
                    </div>
                    <ArrowUpRight
                      size={16}
                      className="mt-1 shrink-0 text-paper/20 transition group-hover:text-brass"
                    />
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <RevealImage
            src={EXPERIENCE}
            alt="Spa du ReHo"
            className="aspect-[4/5] lg:col-span-4 lg:col-start-9"
            imgClassName="grayscale-[15%]"
          />
        </div>
      </section>

      {/* ---------------- CITATION ---------------- */}
      <section className="container-x py-24 text-center sm:py-32">
        <Reveal>
          <Compass className="mx-auto mb-8 text-brass" size={22} strokeWidth={1.2} />
          <blockquote className="mx-auto max-w-3xl font-display text-[clamp(1.7rem,3.4vw,3rem)] italic leading-[1.18] text-night">
            « On ne vient pas ici pour oublier le monde, mais pour se souvenir qu’il peut
            être doux. »
          </blockquote>
          <p className="mt-7 text-[10px] uppercase tracking-[0.24em] text-ash">
            Awa Houngbédji — Directrice de la maison
          </p>
        </Reveal>
      </section>

      {/* ---------------- CTA ---------------- */}
      <section className="relative overflow-hidden bg-night py-28 text-paper sm:py-36">
        <img
          src={CTA}
          alt=""
          loading="lazy"
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-night via-night/70 to-night/20" />
        <div className="relative container-x">
          <Reveal>
            <p className="label label-light mb-5">Votre séjour</p>
            <h2 className="max-w-2xl font-display text-[clamp(2.4rem,5vw,4.8rem)] leading-[0.98]">
              La maison est ouverte.
              <br />
              <em className="italic text-brass">Il ne manque que vous.</em>
            </h2>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link to="/chambres" className="btn btn-light">
                Vérifier les disponibilités <ArrowUpRight size={14} />
              </Link>
              <a href="tel:+22921301240" className="btn btn-outline-light">
                +229 21 30 12 40
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

function AvailabilityBar() {
  const navigate = useNavigate();
  const [checkIn, setCheckIn] = useState(addDaysISO(todayISO(), 7));
  const [checkOut, setCheckOut] = useState(addDaysISO(todayISO(), 10));
  const [guests, setGuests] = useState('2');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkOut <= checkIn) return;
    navigate(`/chambres?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`);
  };

  return (
    <form onSubmit={submit} className="grid gap-3 p-3 sm:grid-cols-[1fr_1fr_0.7fr_auto] sm:items-end">
      <label className="block px-3 py-1.5">
        <span className="label mb-1 block text-[9px]">Arrivée</span>
        <input
          type="date"
          value={checkIn}
          min={todayISO()}
          onChange={(e) => {
            setCheckIn(e.target.value);
            if (e.target.value >= checkOut) {
              setCheckOut(addDaysISO(e.target.value, 2));
            }
          }}
          className="w-full border-none bg-transparent p-0 font-display text-lg outline-none"
        />
      </label>
      <label className="block border-ink/10 px-3 py-1.5 sm:border-l">
        <span className="label mb-1 block text-[9px]">Départ</span>
        <input
          type="date"
          value={checkOut}
          min={addDaysISO(checkIn, 1)}
          onChange={(e) => setCheckOut(e.target.value)}
          className="w-full border-none bg-transparent p-0 font-display text-lg outline-none"
        />
      </label>
      <label className="block border-ink/10 px-3 py-1.5 sm:border-l">
        <span className="label mb-1 block text-[9px]">Voyageurs</span>
        <select
          value={guests}
          onChange={(e) => setGuests(e.target.value)}
          className="w-full cursor-pointer border-none bg-transparent p-0 font-display text-lg outline-none"
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n} {n > 1 ? 'personnes' : 'personne'}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="btn btn-dark h-[52px] sm:px-7">
        Disponibilités <ArrowRight size={14} />
      </button>
    </form>
  );
}

const skeletonCats: Category[] = [
  {
    id: 's1',
    slug: 'ocean',
    name: 'Chambres Océan',
    description: '',
    image: 'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=900&q=70',
    sortOrder: 1,
  },
  {
    id: 's2',
    slug: 'jardin',
    name: 'Suites Jardin',
    description: '',
    image: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=70',
    sortOrder: 2,
  },
  {
    id: 's3',
    slug: 'villa',
    name: 'Villas ReHo',
    description: '',
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=70',
    sortOrder: 3,
  },
];
