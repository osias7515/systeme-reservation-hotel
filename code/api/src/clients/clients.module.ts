import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Client } from './client.entity';
import { Booking } from '../bookings/booking.entity';
import { ClientsService } from './clients.service';
import { ClientsController } from './clients.controller';
import { RolesGuard } from '../auth/roles.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Client, Booking])],
  providers: [ClientsService, RolesGuard],
  controllers: [ClientsController],
  exports: [ClientsService, TypeOrmModule],
})
export class ClientsModule {}
