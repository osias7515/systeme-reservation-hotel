import { Controller, Get, Query } from '@nestjs/common';
import { BookingsService } from '../bookings/bookings.service';
import { AvailabilityQueryDto } from './dto/availability.dto';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  check(@Query() query: AvailabilityQueryDto) {
    return this.bookings.availability(
      query.checkIn,
      query.checkOut,
      query.guests ?? 1,
    );
  }
}
