import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room, RoomCategory } from './room.entity';
import { CreateRoomDto, UpdateRoomDto } from './dto/room.dto';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room) private readonly rooms: Repository<Room>,
    @InjectRepository(RoomCategory) private readonly categories: Repository<RoomCategory>,
  ) {}

  findCategories() {
    return this.categories.find({ order: { sortOrder: 'ASC', name: 'ASC' } });
  }

  async findAll(query: { category?: string; guests?: number; all?: boolean }) {
    const qb = this.rooms
      .createQueryBuilder('room')
      .leftJoinAndSelect('room.category', 'category')
      .orderBy('category.sortOrder', 'ASC')
      .addOrderBy('room.number', 'ASC');

    if (!query.all) qb.andWhere('room.status = :available', { available: 'available' });
    if (query.category) qb.andWhere('category.slug = :slug', { slug: query.category });
    if (query.guests) qb.andWhere('room.capacity >= :guests', { guests: Number(query.guests) });

    return qb.getMany();
  }

  async findOne(id: string) {
    const room = await this.rooms.findOne({ where: { id }, relations: ['category'] });
    if (!room) throw new NotFoundException('Chambre introuvable.');
    return room;
  }

  async findEntity(id: string) {
    return this.rooms.findOne({ where: { id } });
  }

  async create(dto: CreateRoomDto) {
    const category = await this.categories.findOne({ where: { id: dto.categoryId } });
    if (!category) throw new NotFoundException('Catégorie introuvable.');
    const room = this.rooms.create({
      ...dto,
      amenities: dto.amenities ?? [],
      photos: dto.photos ?? [],
      status: (dto.status as any) ?? 'available',
      category,
    });
    return this.rooms.save(room);
  }

  async update(id: string, dto: UpdateRoomDto) {
    const room = await this.findOne(id);
    if (dto.categoryId) {
      const category = await this.categories.findOne({ where: { id: dto.categoryId } });
      if (!category) throw new NotFoundException('Catégorie introuvable.');
      room.category = category;
    }
    Object.assign(room, {
      ...dto,
      status: (dto.status as any) ?? room.status,
      amenities: dto.amenities ?? room.amenities,
      photos: dto.photos ?? room.photos,
    });
    return this.rooms.save(room);
  }

  async remove(id: string) {
    const room = await this.findOne(id);
    await this.rooms.remove(room);
    return { deleted: true };
  }
}
