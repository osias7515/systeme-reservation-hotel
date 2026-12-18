import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Client } from './client.entity';
import { Booking } from '../bookings/booking.entity';
import { CreateClientDto, UpdateClientDto } from './dto/client.dto';

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client) private readonly clients: Repository<Client>,
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
  ) {}

  async findAll(search?: string) {
    const qb = this.clients
      .createQueryBuilder('client')
      .loadRelationCountAndMap('client.bookingCount', 'client.bookings')
      .orderBy('client.createdAt', 'DESC');

    if (search) {
      qb.where(
        '(LOWER(client.firstName) LIKE :s OR LOWER(client.lastName) LIKE :s OR LOWER(client.email) LIKE :s OR client.phone LIKE :s)',
        { s: `%${search.toLowerCase()}%` },
      );
    }
    return qb.getMany();
  }

  async findOne(id: string) {
    const client = await this.clients.findOne({ where: { id } });
    if (!client) throw new NotFoundException('Client introuvable.');
    return client;
  }

  async findByEmail(email: string) {
    return this.clients.findOne({ where: { email: email.trim().toLowerCase() } });
  }

  async create(dto: CreateClientDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.findByEmail(email);
    if (existing) throw new ConflictException('Un client utilise déjà cet e-mail.');
    const client = this.clients.create({
      ...dto,
      email,
      phone: dto.phone ?? '',
      idDocument: dto.idDocument ?? '',
      notes: dto.notes ?? '',
      country: dto.country ?? 'France',
    });
    return this.clients.save(client);
  }

  async update(id: string, dto: UpdateClientDto) {
    const client = await this.findOne(id);
    if (dto.email) {
      const email = dto.email.trim().toLowerCase();
      const existing = await this.findByEmail(email);
      if (existing && existing.id !== id) {
        throw new ConflictException('Un client utilise déjà cet e-mail.');
      }
      dto.email = email;
    }
    Object.assign(client, dto);
    return this.clients.save(client);
  }

  async remove(id: string) {
    await this.findOne(id);
    const count = await this.bookings.count({ where: { client: { id } } });
    if (count > 0) {
      throw new ConflictException(
        `Ce client possède ${count} réservation(s) : archivez-le plutôt que de le supprimer.`,
      );
    }
    await this.clients.delete(id);
    return { deleted: true };
  }
}
