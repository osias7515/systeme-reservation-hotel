import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Instagram, Menu, X } from 'lucide-react';

const NAV = [
  { n: '01', label: 'Chambres', to: '/chambres' },
  { n: '02', label: 'La maison', to: '/#maison' },
  { n: '03', label: 'Expériences', to: '/#experiences' },
];

export function SiteLayout() {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenu(false);
    if (hash) {
      const el = document.querySelector(hash);
      if (el) {
        window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 80);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash, key]);

  const onHome = pathname === '/';
  const transparent =
    pathname === '/confirmation' || (onHome && !scrolled);

  return (
    <div className="grain min-h-screen bg-ivory">
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
          transparent
            ? 'bg-transparent text-paper'
            : 'border-b border-ink/8 bg-ivory/92 text-ink backdrop-blur-md'
        }`}
      >
        <div className="container-x flex h-[76px] items-center justify-between gap-6">
          <Link to="/" className="group flex items-center gap-3" aria-label="ReHo, accueil">
            <span
              className={`flex h-9 w-9 items-center justify-center border font-display text-[11px] tracking-[0.14em] transition-colors ${
                transparent ? 'border-paper/40 text-paper' : 'border-ink/25 text-ink'
              }`}
            >
              RH
            </span>
            <span className="leading-none">
              <span className="block font-display text-lg tracking-[0.08em] uppercase">
                ReHo
              </span>
              <span
                className={`mt-1 block text-[8px] uppercase tracking-[0.34em] ${
                  transparent ? 'text-paper/55' : 'text-ash'
                }`}
              >
                Hôtel boutique · Cotonou
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className={`group flex items-baseline gap-2 text-[11px] uppercase tracking-[0.18em] transition-opacity hover:opacity-60 ${
                  transparent ? 'text-paper/85' : 'text-ink/75'
                }`}
              >
                <span
                  className={`text-[8px] ${
                    transparent ? 'text-brass' : 'text-brass'
                  }`}
                >
                  {item.n}
                </span>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/hotel"
              className={`hidden text-[10px] uppercase tracking-[0.18em] transition-opacity hover:opacity-60 md:block ${
                transparent ? 'text-paper/60' : 'text-ash'
              }`}
            >
              Espace hôtel
            </Link>
            <Link
              to="/chambres"
              className={`btn hidden px-5 py-3 sm:inline-flex ${
                transparent ? 'btn-outline-light' : 'btn-dark'
              }`}
            >
              Réserver
              <ArrowUpRight size={13} />
            </Link>
            <button
              type="button"
              onClick={() => setMenu(true)}
              aria-label="Ouvrir le menu"
              className={`flex h-10 w-10 items-center justify-center border lg:hidden ${
                transparent ? 'border-paper/30' : 'border-ink/20'
              }`}
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div
            className="fixed inset-0 z-[80] flex flex-col bg-night text-paper"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="container-x flex h-[76px] items-center justify-between">
              <span className="font-display text-lg tracking-[0.08em] uppercase">ReHo</span>
              <button
                type="button"
                onClick={() => setMenu(false)}
                aria-label="Fermer le menu"
                className="flex h-10 w-10 items-center justify-center border border-paper/25"
              >
                <X size={18} />
              </button>
            </div>
            <nav className="container-x flex flex-1 flex-col justify-center gap-2">
              {NAV.map((item, i) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + i * 0.06, duration: 0.5 }}
                >
                  <Link
                    to={item.to}
                    className="group flex items-baseline gap-4 border-b border-paper/10 py-5"
                  >
                    <span className="text-[10px] text-brass">{item.n}</span>
                    <span className="font-display text-4xl">{item.label}</span>
                    <ArrowUpRight
                      size={18}
                      className="ml-auto text-paper/35 transition group-hover:text-brass"
                    />
                  </Link>
                </motion.div>
              ))}
              <Link
                to="/hotel"
                className="mt-8 text-[10px] uppercase tracking-[0.24em] text-paper/50"
              >
                Espace hôtel
              </Link>
            </nav>
            <div className="container-x pb-10 text-[11px] uppercase tracking-[0.16em] text-paper/40">
              Boulevard de la Marina · Cotonou · +229 21 30 12 40
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main>
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

function Footer() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  return (
    <footer className="bg-night text-paper">
      <div className="container-x pb-10 pt-20">
        <div className="grid gap-12 border-b border-paper/12 pb-16 lg:grid-cols-[1.2fr_0.8fr_0.8fr_1fr]">
          <div>
            <p className="label label-light mb-4">ReHo</p>
            <p className="max-w-xs font-display text-3xl leading-tight text-paper/90">
              Une maison face à l’Atlantique, ouverte sur le large.
            </p>
            <div className="mt-8 flex gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center border border-paper/20 transition hover:border-brass hover:text-brass"
              >
                <Instagram size={15} />
              </a>
              <a
                href="mailto:bonjour@reho.bj"
                className="flex h-9 items-center border border-paper/20 px-4 text-[10px] uppercase tracking-[0.16em] transition hover:border-brass hover:text-brass"
              >
                Nous écrire
              </a>
            </div>
          </div>

          <div>
            <p className="label label-light mb-4">Séjour</p>
            <ul className="space-y-2.5 text-sm text-paper/65">
              <li><Link className="hover:text-paper" to="/chambres">Chambres & suites</Link></li>
              <li><Link className="hover:text-paper" to="/chambres?category=villa">Villas</Link></li>
              <li><Link className="hover:text-paper" to="/chambres">Disponibilités</Link></li>
              <li><Link className="hover:text-paper" to="/hotel">Espace hôtel</Link></li>
            </ul>
          </div>

          <div>
            <p className="label label-light mb-4">Adresse</p>
            <address className="not-italic text-sm leading-relaxed text-paper/65">
              Boulevard de la Marina
              <br />
              Cotonou, Bénin
              <br />
              <a href="tel:+22921301240" className="mt-3 inline-block hover:text-paper">
                +229 21 30 12 40
              </a>
              <br />
              <a href="mailto:bonjour@reho.bj" className="hover:text-paper">
                bonjour@reho.bj
              </a>
            </address>
          </div>

          <div>
            <p className="label label-light mb-4">Lettre de la maison</p>
            <p className="mb-4 text-sm text-paper/55">
              Saisons, ouvertures et séjours confidentiels. Une lettre rare.
            </p>
            {sent ? (
              <p className="border border-brass/40 px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-brass">
                Merci — à très vite.
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (email.includes('@')) setSent(true);
                }}
                className="flex"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Votre e-mail"
                  className="field field-dark min-w-0 flex-1"
                  aria-label="Votre e-mail"
                />
                <button className="btn btn-brass px-4" type="submit" aria-label="S’inscrire">
                  <ArrowUpRight size={15} />
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-7 text-[10px] uppercase tracking-[0.16em] text-paper/35 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} ReHo — Tous droits réservés</span>
          <span className="flex gap-5">
            <span>Mentions légales</span>
            <span>Confidentialité</span>
            <span className="text-paper/55">Cotonou · GMT+1</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
