import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  BedDouble,
  CalendarDays,
  CalendarRange,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/hotel/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/hotel/admin/planning', label: 'Planning', icon: CalendarRange },
  { to: '/hotel/admin/reservations', label: 'Réservations', icon: CalendarDays },
  { to: '/hotel/admin/disponibilites', label: 'Disponibilités', icon: BedDouble },
  { to: '/hotel/admin/chambres', label: 'Chambres', icon: BedDouble },
  { to: '/hotel/admin/clients', label: 'Clients', icon: Users },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [location.pathname]);

  const signOut = () => {
    logout();
    navigate('/hotel', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f2eee7] text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col bg-night text-paper lg:flex">
        <SidebarContent user={user} signOut={signOut} />
      </aside>

      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="Fermer le menu"
              className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col bg-night text-paper lg:hidden"
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute right-4 top-5 flex h-8 w-8 items-center justify-center border border-paper/20"
                aria-label="Fermer"
              >
                <X size={15} />
              </button>
              <SidebarContent user={user} signOut={signOut} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-ink/8 bg-[#f2eee7]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-9 w-9 items-center justify-center border border-ink/15 lg:hidden"
              aria-label="Ouvrir le menu"
            >
              <Menu size={17} />
            </button>
            <p className="hidden text-[10px] uppercase tracking-[0.18em] text-ash sm:block">
              {format(new Date(), "EEEE d MMMM yyyy", { locale: fr })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              target="_blank"
              className="hidden items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-ash transition hover:text-ink sm:flex"
            >
              Voir le site <ExternalLink size={12} />
            </Link>
            <span className="h-5 w-px bg-ink/10" />
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-night text-[10px] font-semibold text-paper">
                {user ? `${user.firstName[0]}${user.lastName[0]}` : '—'}
              </span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-[11px] font-semibold">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="block text-[9px] uppercase tracking-[0.12em] text-ash">
                  {user?.role === 'admin' ? 'Administration' : 'Réception'}
                </span>
              </span>
            </div>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  user,
  signOut,
}: {
  user: { firstName: string; lastName: string; role: string } | null;
  signOut: () => void;
}) {
  return (
    <>
      <div className="border-b border-paper/10 px-6 py-6">
        <Link to="/hotel/admin" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center border border-brass/50 font-display text-[11px] tracking-[0.12em] text-brass">
            RH
          </span>
          <span>
            <span className="block font-display text-lg leading-none">ReHo</span>
            <span className="mt-1 block text-[8px] uppercase tracking-[0.28em] text-paper/40">
              Espace hôtel
            </span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-5" data-lenis-prevent>
        <p className="px-6 pb-3 text-[9px] uppercase tracking-[0.22em] text-paper/30">
          Pilotage
        </p>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 border-l-2 px-6 py-2.5 text-[12px] transition ${
                isActive
                  ? 'border-brass bg-paper/6 text-paper'
                  : 'border-transparent text-paper/55 hover:bg-paper/4 hover:text-paper/90'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  size={16}
                  className={isActive ? 'text-brass' : 'text-paper/35 group-hover:text-paper/60'}
                />
                {item.label}
                {isActive && <span className="ml-auto h-1 w-1 rotate-45 bg-brass" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-paper/10 p-4">
        <div className="mb-3 flex items-center gap-3 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-paper/10 text-[10px] font-semibold">
            {user ? `${user.firstName[0]}${user.lastName[0]}` : '—'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-[9px] uppercase tracking-[0.1em] text-paper/35">
              {user?.role === 'admin' ? 'Admin' : 'Réception'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            to="/"
            target="_blank"
            className="flex flex-1 items-center justify-center gap-2 border border-paper/15 py-2 text-[9px] uppercase tracking-[0.12em] text-paper/55 transition hover:border-paper/35 hover:text-paper"
          >
            Site <ArrowUpRight size={11} />
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="flex flex-1 items-center justify-center gap-2 border border-paper/15 py-2 text-[9px] uppercase tracking-[0.12em] text-paper/55 transition hover:border-terracotta/60 hover:text-terracotta"
          >
            Quitter <LogOut size={11} />
          </button>
        </div>
      </div>
    </>
  );
}
