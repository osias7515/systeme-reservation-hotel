import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Booking } from '../bookings/booking.entity';

export type RoomStatus = 'available' | 'maintenance' | 'hidden';

@Entity('room_categories')
export class RoomCategory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  slug: string;

  @Column()
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column()
  image: string;

  @Column({ default: 0 })
  sortOrder: number;

  @OneToMany(() => Room, (room) => room.category)
  rooms: Room[];
}

@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  number: string;

  @Column()
  name: string;

  @ManyToOne(() => RoomCategory, (category) => category.rooms, {
    eager: true,
    onDelete: 'RESTRICT',
  })
  category: RoomCategory;

  @Column({ type: 'float' })
  pricePerNight: number;

  @Column({ default: 2 })
  capacity: number;

  @Column({ default: 30 })
  size: number;

  @Column({ default: 'Lit king size' })
  bed: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ type: 'simple-json', default: '[]' })
  amenities: string[];

  @Column({ type: 'simple-json', default: '[]' })
  photos: string[];

  @Column({ type: 'simple-enum', enum: ['available', 'maintenance', 'hidden'], default: 'available' })
  status: RoomStatus;

  @OneToMany(() => Booking, (booking) => booking.room)
  bookings: Booking[];

  @CreateDateColumn()
  createdAt: Date;
}
