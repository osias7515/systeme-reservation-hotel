import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { Booking, BookingStatus } from './booking.entity';
import { Room } from '../rooms/room.entity';
import { Client } from '../clients/client.entity';
import {
  CreateBookingDto,
  PublicBookingDto,
  UpdateBookingDto,
} from './dto/booking.dto';
import { ClientsService } from '../clients/clients.service';
import { MailService } from '../mail/mail.service';
import {
  isValidISODate,
  nightsBetween,
  overlaps,
} from '../common/date.utils';

const STATUSES: BookingStatus[] = ['confirmed', 'checked_in', 'completed', 'cancelled'];
const BLOCKING: BookingStatus[] = ['confirmed', 'checked_in'];

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    private readonly clients: ClientsService,
    private readonly mail: MailService,
    private readonly dataSource: DataSource,
  ) {}

  private assertDates(checkIn: string, checkOut: string) {
    if (!isValidISODate(checkIn) || !isValidISODate(checkOut)) {
      throw new BadRequestException('Dates invalides (format attendu : AAAA-MM-JJ).');
    }
    if (nightsBetween(checkIn, checkOut) < 1) {
      throw new BadRequestException("La date de départ doit être postérieure à l'arrivée.");
    }
  }

  private reference() {
    const stamp = Date.now().toString(36).toUpperCase().slice(-5);
    const rand = Math.random().toString(36).toUpperCase().slice(2, 4);
    return `RHO-${stamp}${rand}`;
  }

  async findAll(query: {
    status?: string;
    search?: string;
    from?: string;
    to?: string;
  }) {
    const all = await this.bookings.find({
      relations: ['room', 'room.category', 'client'],
      order: { checkIn: 'DESC', createdAt: 'DESC' },
    });

    return all.filter((b) => {
      if (query.status && b.status !== query.status) return false;
      if (query.from && b.checkOut <= query.from) return false;
      if (query.to && b.checkIn >= query.to) return false;
      if (query.search) {
        const s = query.search.toLowerCase();
        const hay = `${b.reference} ${b.client.firstName} ${b.client.lastName} ${b.client.email} ${b.room.number} ${b.room.name}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }

  async findPlanning(from: string, to: string) {
    if (!isValidISODate(from) || !isValidISODate(to) || from >= to) {
      throw new BadRequestException('Période de planning invalide.');
    }
    const rooms = await this.rooms.find({
      where: { status: Not('hidden') },
      relations: ['category'],
      order: { number: 'ASC' },
    });
    const bookings = await this.bookings
      .createQueryBuilder('booking')
      .leftJoinAndSelect('booking.client', 'client')
      .leftJoinAndSelect('booking.room', 'room')
      .leftJoinAndSelect('room.category', 'category')
      .where('booking.status != :cancelled', { cancelled: 'cancelled' })
      .andWhere('booking.checkIn < :to', { to })
      .andWhere('booking.checkOut > :from', { from })
      .orderBy('booking.checkIn', 'ASC')
      .getMany();

    return { from, to, rooms, bookings };
  }

  async findOne(id: string) {
    const booking = await this.bookings.findOne({
      where: { id },
      relations: ['room', 'room.category', 'client'],
    });
    if (!booking) throw new NotFoundException('Réservation introuvable.');
    return booking;
  }

  private async conflict(
    roomId: string,
    checkIn: string,
    checkOut: string,
    excludeId?: string,
  ) {
    const candidates = await this.bookings.find({
      where: { room: { id: roomId }, status: Not('cancelled') },
      relations: ['client'],
    });
    return candidates.find(
      (b) =>
        b.id !== excludeId && overlaps(checkIn, checkOut, b.checkIn, b.checkOut),
    );
  }

  private async createInternal(input: {
    roomId: string;
    clientId: string;
    checkIn: string;
    checkOut: string;
    adults?: number;
    children?: number;
    notes?: string;
    status?: string;
  }) {
    this.assertDates(input.checkIn, input.checkOut);

    return this.dataSource.transaction(async (manager) => {
      const room = await manager.findOne(Room, {
        where: { id: input.roomId },
        relations: ['category'],
      });
      if (!room) throw new NotFoundException('Chambre introuvable.');
      if (room.status === 'hidden' || room.status === 'maintenance') {
        throw new ConflictException('Cette chambre n’est pas ouverte à la réservation.');
      }

      const client = await manager.findOne(Client, { where: { id: input.clientId } });
      if (!client) throw new NotFoundException('Client introuvable.');

      const guests = (input.adults ?? 1) + (input.children ?? 0);
      if (guests > room.capacity) {
        throw new ConflictException(
          `Cette chambre accueille ${room.capacity} personne(s) maximum.`,
        );
      }

      const existing = await manager
        .createQueryBuilder(Booking, 'b')
        .where('b.roomId = :roomId', { roomId: room.id })
        .andWhere('b.status != :cancelled', { cancelled: 'cancelled' })
        .andWhere('b.checkIn < :checkOut', { checkOut: input.checkOut })
        .andWhere('b.checkOut > :checkIn', { checkIn: input.checkIn })
        .getOne();

      if (existing) {
        throw new ConflictException(
          `Chambre indisponible sur ces dates (réservation ${existing.reference}).`,
        );
      }

      const nights = nightsBetween(input.checkIn, input.checkOut);
      const booking = manager.create(Booking, {
        reference: this.reference(),
        room,
        client,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        adults: input.adults ?? 1,
        children: input.children ?? 0,
        notes: input.notes ?? '',
        status: (input.status as BookingStatus) ?? 'confirmed',
        total: nights * room.pricePerNight,
      });
      return manager.save(booking);
    });
  }

  async create(dto: CreateBookingDto) {
    const booking = await this.createInternal(dto);
    return { ...booking, ticket: await this.mail.sendTicket(booking) };
  }

  async createPublic(dto: PublicBookingDto) {
    const email = dto.email.trim().toLowerCase();
    let client = await this.clients.findByEmail(email);
    if (!client) {
      client = await this.clients.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email,
        phone: dto.phone,
        country: dto.country,
      });
    }
    const booking = await this.createInternal({
      roomId: dto.roomId,
      clientId: client.id,
      checkIn: dto.checkIn,
      checkOut: dto.checkOut,
      adults: dto.adults,
      children: dto.children,
      notes: dto.notes,
    });
    return { ...booking, ticket: await this.mail.sendTicket(booking) };
  }

  async sendTicket(id: string) {
    const booking = await this.findOne(id);
    return this.mail.sendTicket(booking);
  }

  async update(id: string, dto: UpdateBookingDto) {
    const booking = await this.findOne(id);
    const checkIn = dto.checkIn ?? booking.checkIn;
    const checkOut = dto.checkOut ?? booking.checkOut;
    const roomId = dto.roomId ?? booking.room.id;
    this.assertDates(checkIn, checkOut);

    if (dto.roomId || dto.checkIn || dto.checkOut) {
      const conflict = await this.conflict(roomId, checkIn, checkOut, id);
      if (conflict) {
        throw new ConflictException(
          `Chambre indisponible sur ces dates (réservation ${conflict.reference}).`,
        );
      }
    }

    if (dto.clientId && dto.clientId !== booking.client.id) {
      const client = await this.clients.findOne(dto.clientId);
      booking.client = client;
    }

    if (dto.roomId && dto.roomId !== booking.room.id) {
      const room = await this.rooms.findOne({ where: { id: dto.roomId } });
      if (!room) throw new NotFoundException('Chambre introuvable.');
      booking.room = room;
      booking.total = nightsBetween(checkIn, checkOut) * room.pricePerNight;
    } else if (dto.checkIn || dto.checkOut) {
      booking.total = nightsBetween(checkIn, checkOut) * booking.room.pricePerNight;
    }

    booking.checkIn = checkIn;
    booking.checkOut = checkOut;
    if (dto.adults !== undefined) booking.adults = dto.adults;
    if (dto.children !== undefined) booking.children = dto.children;
    if (dto.notes !== undefined) booking.notes = dto.notes;
    if (dto.status !== undefined) {
      if (!STATUSES.includes(dto.status as BookingStatus)) {
        throw new BadRequestException('Statut inconnu.');
      }
      booking.status = dto.status as BookingStatus;
    }
    return this.bookings.save(booking);
  }

  async updateStatus(id: string, status: string) {
    if (!STATUSES.includes(status as BookingStatus)) {
      throw new BadRequestException('Statut inconnu.');
    }
    const booking = await this.findOne(id);
    booking.status = status as BookingStatus;
    return this.bookings.save(booking);
  }

  async remove(id: string) {
    const booking = await this.findOne(id);
    await this.bookings.remove(booking);
    return { deleted: true };
  }

  async availability(checkIn: string, checkOut: string, guests = 1) {
    this.assertDates(checkIn, checkOut);
    const nights = nightsBetween(checkIn, checkOut);

    const rooms = await this.rooms.find({
      where: { status: Not('hidden') },
      relations: ['category'],
      order: { number: 'ASC' },
    });
    const active = await this.bookings.find({
      where: { status: Not('cancelled') },
      relations: ['client'],
    });

    return {
      checkIn,
      checkOut,
      nights,
      rooms: rooms.map((room) => {
        const conflicts = active
          .filter(
            (b) =>
              b.room?.id === room.id &&
              BLOCKING.includes(b.status) &&
              overlaps(checkIn, checkOut, b.checkIn, b.checkOut),
          )
          .map((b) => ({
            bookingId: b.id,
            reference: b.reference,
            checkIn: b.checkIn,
            checkOut: b.checkOut,
            status: b.status,
          }));
        const fits = room.capacity >= Number(guests);
        return {
          ...room,
          available: room.status === 'available' && fits && conflicts.length === 0,
          reason:
            room.status === 'maintenance'
              ? 'Chambre en entretien'
              : !fits
                ? 'Capacité insuffisante'
                : conflicts.length > 0
                  ? 'Déjà réservée sur ces dates'
                  : null,
          conflicts,
        };
      }),
    };
  }
}
