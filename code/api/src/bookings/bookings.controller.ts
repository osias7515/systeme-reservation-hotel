import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { BookingsService } from './bookings.service';
import {
  BookingQueryDto,
  CreateBookingDto,
  PublicBookingDto,
  UpdateBookingDto,
} from './dto/booking.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { renderTicketPage } from '../mail/ticket.template';

@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post('public')
  createPublic(@Body() dto: PublicBookingDto) {
    return this.bookings.createPublic(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('planning')
  planning(@Query('from') from: string, @Query('to') to: string) {
    return this.bookings.findPlanning(from, to);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get()
  findAll(@Query() query: BookingQueryDto) {
    return this.bookings.findAll(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bookings.findOne(id);
  }

  @Get(':id/ticket')
  async ticket(
    @Param('id') id: string,
    @Query('email') email: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    const booking = await this.bookings.findOne(id);
    if (
      !email ||
      email.trim().toLowerCase() !== booking.client.email.trim().toLowerCase()
    ) {
      throw new NotFoundException('Ticket introuvable.');
    }
    res.type('text/html; charset=utf-8');
    return renderTicketPage(booking);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post(':id/ticket')
  resendTicket(@Param('id') id: string) {
    return this.bookings.sendTicket(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post()
  create(@Body() dto: CreateBookingDto) {
    return this.bookings.create(dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.bookings.updateStatus(id, status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBookingDto) {
    return this.bookings.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.bookings.remove(id);
  }
}
