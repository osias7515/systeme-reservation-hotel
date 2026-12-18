import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Room } from '../rooms/room.entity';
import { Client } from '../clients/client.entity';

export type BookingStatus = 'confirmed' | 'checked_in' | 'completed' | 'cancelled';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  reference: string;

  @ManyToOne(() => Room, (room) => room.bookings, {
    eager: true,
    onDelete: 'RESTRICT',
  })
  room: Room;

  @ManyToOne(() => Client, (client) => client.bookings, {
    eager: true,
    onDelete: 'RESTRICT',
  })
  client: Client;

  @Column({ type: 'date' })
  checkIn: string;

  @Column({ type: 'date' })
  checkOut: string;

  @Column({ type: 'simple-enum', enum: ['confirmed', 'checked_in', 'completed', 'cancelled'], default: 'confirmed' })
  status: BookingStatus;

  @Column({ default: 1 })
  adults: number;

  @Column({ default: 0 })
  children: number;

  @Column({ type: 'float', default: 0 })
  total: number;

  @Column({ type: 'text', default: '' })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
