import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BedDouble,
  CalendarCheck,
  CalendarDays,
  Euro,
  LogIn,
  LogOut,
  Plus,
  Users,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { Stats } from '../../lib/types';
import {
  bookingStatusLabel,
  bookingStatusTone,
  dayLetter,
  dayNumber,
  fullName,
  money,
  shortDate,
} from '../../lib/format';
import { ErrorNote, PageHeader, StatusBadge } from '../../components/ui';

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    api
      .get<Stats>('/dashboard/stats')
      .then(setStats)
      .catch((e) => setError(e.message));
  };

  useEffect(load, []);

  return (
    <div>
      <PageHeader
        eyebrow="Vue d’ensemble"
        title="Bonjour, la maison tourne."
        description="L’essentiel de la journée : occupation, mouvements et réservations récentes."
        actions={
          <>
            <Link to="/hotel/admin/planning" className="btn btn-ghost bg-white">
              <CalendarDays size={14} /> Planning
            </Link>
            <Link to="/hotel/admin/reservations?new=1" className="btn btn-dark">
              <Plus size={14} /> Nouvelle réservation
            </Link>
          </>
        }
      />

      {error && <ErrorNote message={error} onRetry={load} />}

      {!stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-[132px]" />
          ))}
          <div className="skeleton h-72 sm:col-span-2 xl:col-span-4" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              icon={BedDouble}
              label="Taux d’occupation"
              value={`${stats.kpis.occupancyRate}%`}
              sub={`${stats.kpis.occupiedRooms} / ${stats.kpis.totalRooms} chambres ce soir`}
              accent
            />
            <Kpi
              icon={LogIn}
              label="Arrivées du jour"
              value={String(stats.kpis.arrivals)}
              sub={`${stats.kpis.inHouse} clients en séjour`}
            />
            <Kpi
              icon={LogOut}
              label="Départs du jour"
              value={String(stats.kpis.departures)}
              sub={`${stats.kpis.availableTonight} chambres libres ce soir`}
            />
            <Kpi
              icon={Euro}
              label="CA du mois"
              value={money(stats.kpis.revenue)}
              sub={`ADR ${money(stats.kpis.adr)} · ${stats.kpis.nightsSold} nuits vendues`}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <section className="admin-card p-5 sm:p-6">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="label mb-1">7 prochains jours</p>
                  <h2 className="font-display text-2xl">Prévision d’occupation</h2>
                </div>
                <span className="pill border-sea/25 bg-sea/5 text-sea">
                  {stats.kpis.upcoming} séjours à venir
                </span>
              </div>

              <div className="flex h-44 items-end gap-2 sm:gap-3">
                {stats.forecast.map((day) => (
                  <div key={day.date} className="group flex h-full flex-1 flex-col justify-end">
                    <p className="mb-1.5 text-center text-[10px] font-semibold text-ink/55 opacity-0 transition group-hover:opacity-100">
                      {day.rate}%
                    </p>
                    <div
                      title={`${day.rate}% · ${day.occupied}/${day.rooms} chambres`}
                      className={`relative w-full overflow-hidden bg-ink/5 ${
                        day.date === stats.today ? 'ring-1 ring-brass' : ''
                      }`}
                      style={{ height: '100%' }}
                    >
                      <div
                        className={`absolute inset-x-0 bottom-0 transition-[height] duration-700 ${
                          day.date === stats.today ? 'bg-brass' : 'bg-night/80 group-hover:bg-night'
                        }`}
                        style={{ height: `${Math.max(day.rate, 3)}%` }}
                      />
                    </div>
                    <div className="mt-2 text-center">
                      <p className="text-[9px] uppercase text-ash">{dayLetter(day.date)}</p>
                      <p
                        className={`text-[11px] ${
                          day.date === stats.today ? 'font-bold text-ink' : 'text-ink/60'
                        }`}
                      >
                        {dayNumber(day.date)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-ink/8 pt-4 text-[10px] uppercase tracking-[0.12em] text-ash">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 bg-brass" /> Aujourd’hui
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 bg-night/80" /> Occupation prévue
                </span>
              </div>
            </section>

            <div className="grid gap-5">
              <section className="admin-card p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-xl">Arrivées</h2>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-ash">
                    {stats.kpis.arrivals} aujourd’hui
                  </span>
                </div>
                {stats.arrivalsList.length ? (
                  <ul className="space-y-3">
                    {stats.arrivalsList.map((b) => (
                      <li key={b.id} className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-night text-[9px] font-semibold text-paper">
                          {b.client.firstName[0]}
                          {b.client.lastName[0]}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-semibold">{fullName(b.client)}</p>
                          <p className="text-[10px] text-ash">
                            Ch. {b.room.number} · {b.adults + b.children} pers.
                          </p>
                        </div>
                        <StatusBadge tone={b.status}>{bookingStatusLabel[b.status]}</StatusBadge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-[12px] text-ash">Aucune arrivée aujourd’hui.</p>
                )}
              </section>

              <section className="admin-card p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-xl">Départs</h2>
                  <span className="text-[10px] uppercase tracking-[0.12em] text-ash">
                    {stats.kpis.departures} aujourd’hui
                  </span>
                </div>
                {stats.departuresList.length ? (
                  <ul className="space-y-3">
                    {stats.departuresList.map((b) => (
                      <li key={b.id} className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brass/15 text-[9px] font-semibold text-[#7d6135]">
                          {b.client.firstName[0]}
                          {b.client.lastName[0]}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[12px] font-semibold">{fullName(b.client)}</p>
                          <p className="text-[10px] text-ash">
                            Ch. {b.room.number} · départ {shortDate(b.checkOut)}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold">{money(b.total)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-[12px] text-ash">Aucun départ aujourd’hui.</p>
                )}
              </section>
            </div>
          </div>

          <section className="admin-card mt-5 overflow-hidden">
            <div className="flex items-center justify-between p-5">
              <div>
                <p className="label mb-1">Derniers mouvements</p>
                <h2 className="font-display text-2xl">Réservations récentes</h2>
              </div>
              <Link
                to="/hotel/admin/reservations"
                className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-ash hover:text-ink"
              >
                Tout voir <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Référence</th>
                    <th>Client</th>
                    <th>Chambre</th>
                    <th>Séjour</th>
                    <th>Statut</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.map((b) => (
                    <tr key={b.id}>
                      <td className="font-mono text-[11px] text-ash">{b.reference}</td>
                      <td>
                        <span className="font-semibold">{fullName(b.client)}</span>
                        <span className="block text-[10px] text-ash">{b.client.email}</span>
                      </td>
                      <td>
                        <span className="font-semibold">{b.room.number}</span>
                        <span className="block text-[10px] text-ash">{b.room.name}</span>
                      </td>
                      <td className="whitespace-nowrap text-[11px]">
                        {shortDate(b.checkIn)} → {shortDate(b.checkOut)}
                      </td>
                      <td>
                        <StatusBadge tone={b.status}>{bookingStatusLabel[b.status]}</StatusBadge>
                      </td>
                      <td className="text-right font-semibold">{money(b.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MiniStat icon={Users} label="Clients" value={String(stats.kpis.totalClients)} to="/hotel/admin/clients" />
            <MiniStat icon={CalendarCheck} label="Séjours à venir" value={String(stats.kpis.upcoming)} to="/hotel/admin/reservations" />
            <MiniStat icon={BedDouble} label="Chambres libres ce soir" value={String(stats.kpis.availableTonight)} to="/hotel/admin/disponibilites" />
            <MiniStat icon={Euro} label="Prix moyen (ADR)" value={money(stats.kpis.adr)} to="/hotel/admin/reservations" />
          </div>
        </>
      )}
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  accent = false,
}: {
  icon: typeof BedDouble;
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
}) {
  return (
    <div className={`admin-card p-5 ${accent ? 'bg-night text-paper' : ''}`}>
      <div className="flex items-start justify-between">
        <p className={`label ${accent ? 'label-light' : ''}`}>{label}</p>
        <span
          className={`flex h-8 w-8 items-center justify-center ${
            accent ? 'bg-paper/10 text-brass' : 'bg-brass/10 text-[#7d6135]'
          }`}
        >
          <Icon size={15} />
        </span>
      </div>
      <p className="mt-5 font-display text-4xl leading-none">{value}</p>
      <p className={`mt-2 text-[11px] ${accent ? 'text-paper/50' : 'text-ash'}`}>{sub}</p>
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
  to,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="admin-card group flex items-center gap-4 p-4 transition hover:border-brass/40"
    >
      <span className="flex h-10 w-10 items-center justify-center bg-ivory text-[#7d6135]">
        <Icon size={16} />
      </span>
      <div>
        <p className="text-[10px] uppercase tracking-[0.12em] text-ash">{label}</p>
        <p className="font-display text-xl">{value}</p>
      </div>
      <ArrowUpRight size={14} className="ml-auto text-ash/40 transition group-hover:text-brass" />
    </Link>
  );
}
