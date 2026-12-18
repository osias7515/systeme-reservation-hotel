import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { AvailabilityController } from './availability.controller';

@Module({
  imports: [BookingsModule],
  controllers: [AvailabilityController],
})
export class AvailabilityModule {}
