import { Link } from 'react-router-dom';
import { ArrowUpRight, BedDouble, Users } from 'lucide-react';
import type { AvailabilityRoom, Room } from '../lib/types';
import { money } from '../lib/format';
import { StatusBadge } from './ui';

export function RoomCard({
  room,
  availability,
  query = '',
}: {
  room: Room;
  availability?: AvailabilityRoom;
  query?: string;
}) {
  const href = `/chambres/${room.id}${query ? `?${query}` : ''}`;
  return (
    <article className="group flex h-full flex-col">
      <Link to={href} className="relative block aspect-[4/3] overflow-hidden bg-sand">
        <img
          src={room.photos[0] ?? room.category.image}
          alt={room.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent opacity-70" />
        <div className="absolute left-4 top-4">
          {availability ? (
            <span
              className={`border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] backdrop-blur ${
                availability.available
                  ? 'border-paper/40 bg-night/55 text-paper'
                  : 'border-paper/30 bg-ink/65 text-paper/70'
              }`}
            >
              {availability.available ? 'Disponible' : availability.reason}
            </span>
          ) : (
            <span className="border border-paper/35 bg-night/35 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-paper backdrop-blur">
              {room.category.name}
            </span>
          )}
        </div>
        <span className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center border border-paper/30 bg-paper/10 text-paper backdrop-blur transition-colors group-hover:bg-paper group-hover:text-ink">
          <ArrowUpRight size={16} />
        </span>
      </Link>

      <div className="flex flex-1 flex-col border-b border-ink/10 pb-5 pt-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="label mb-1.5">{room.category.name}</p>
            <h3 className="font-display text-2xl leading-tight">{room.name}</h3>
          </div>
          <div className="text-right">
            <p className="font-display text-lg leading-none">{money(room.pricePerNight)}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-ash">/ nuit</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-ash">
          <span className="inline-flex items-center gap-1.5">
            <Users size={12} /> {room.capacity} pers.
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BedDouble size={12} /> {room.bed}
          </span>
          <span>{room.size} m²</span>
          {room.status !== 'available' && !availability && (
            <StatusBadge tone={room.status}>
              {room.status === 'maintenance' ? 'Entretien' : 'Masquée'}
            </StatusBadge>
          )}
        </div>
      </div>
    </article>
  );
}
