import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SeedService } from './seed.service';
import { User } from '../users/user.entity';
import { Room, RoomCategory } from '../rooms/room.entity';
import { Client } from '../clients/client.entity';
import { Booking } from '../bookings/booking.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, Room, RoomCategory, Client, Booking])],
  providers: [SeedService],
})
export class SeedModule {}
