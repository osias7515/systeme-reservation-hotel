import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { Booking } from '../bookings/booking.entity';
import { Client } from '../clients/client.entity';
import { Room } from '../rooms/room.entity';
import { addDaysISO, nightsBetween, todayISO } from '../common/date.utils';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(Client) private readonly clients: Repository<Client>,
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
  ) {}

  async stats() {
    const today = todayISO();
    const month = today.slice(0, 7);

    const [allRooms, bookings, totalClients] = await Promise.all([
      this.rooms.find({ where: { status: Not('hidden') }, relations: ['category'] }),
      this.bookings.find({
        relations: ['room', 'room.category', 'client'],
        order: { createdAt: 'DESC' },
      }),
      this.clients.count(),
    ]);

    const blocking = bookings.filter((b) => b.status === 'confirmed' || b.status === 'checked_in');

    const occupiedTonight = new Set(
      blocking
        .filter((b) => b.checkIn <= today && b.checkOut > today)
        .map((b) => b.room.id),
    );

    const inHouse = blocking.filter((b) => b.checkIn <= today && b.checkOut > today);
    const arrivals = blocking.filter((b) => b.checkIn === today);
    const departures = bookings.filter(
      (b) => b.checkOut === today && b.status !== 'cancelled',
    );

    const activeBookings = bookings.filter((b) => b.status !== 'cancelled');
    const monthBookings = activeBookings.filter((b) => b.checkIn.startsWith(month));
    const revenue = monthBookings.reduce((sum, b) => sum + Number(b.total), 0);
    const nightsSold = monthBookings.reduce(
      (sum, b) => sum + Math.max(1, nightsBetween(b.checkIn, b.checkOut)),
      0,
    );

    const forecast = Array.from({ length: 7 }, (_, i) => {
      const date = addDaysISO(today, i);
      const occupied = new Set(
        blocking
          .filter((b) => b.checkIn <= date && b.checkOut > date)
          .map((b) => b.room.id),
      ).size;
      return {
        date,
        occupied,
        rooms: allRooms.length,
        rate: allRooms.length ? Math.round((occupied / allRooms.length) * 100) : 0,
      };
    });

    const statuses = ['confirmed', 'checked_in', 'completed', 'cancelled'] as const;
    const statusBreakdown = statuses.map((status) => ({
      status,
      count: bookings.filter((b) => b.status === status).length,
    }));

    const recent = [...bookings]
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 6);

    const upcoming = blocking
      .filter((b) => b.checkIn > today)
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
      .slice(0, 5);

    return {
      today,
      kpis: {
        occupancyRate: allRooms.length
          ? Math.round((occupiedTonight.size / allRooms.length) * 100)
          : 0,
        occupiedRooms: occupiedTonight.size,
        availableTonight: Math.max(0, allRooms.length - occupiedTonight.size),
        totalRooms: allRooms.length,
        inHouse: inHouse.length,
        arrivals: arrivals.length,
        departures: departures.length,
        revenue,
        adr: nightsSold ? Math.round(revenue / nightsSold) : 0,
        nightsSold,
        totalClients,
        upcoming: blocking.filter((b) => b.checkIn > today).length,
      },
      forecast,
      statusBreakdown,
      recent,
      upcoming,
      arrivalsList: arrivals.slice(0, 5),
      departuresList: departures.slice(0, 5),
    };
  }
}
