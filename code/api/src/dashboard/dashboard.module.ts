import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from '../bookings/booking.entity';
import { Client } from '../clients/client.entity';
import { Room } from '../rooms/room.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Booking, Client, Room])],
  providers: [DashboardService],
  controllers: [DashboardController],
})
export class DashboardModule {}
