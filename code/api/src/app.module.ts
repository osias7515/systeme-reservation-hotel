import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { mkdirSync } from 'fs';
import { AuthModule } from './auth/auth.module';
import { RoomsModule } from './rooms/rooms.module';
import { ClientsModule } from './clients/clients.module';
import { BookingsModule } from './bookings/bookings.module';
import { AvailabilityModule } from './availability/availability.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { SeedModule } from './seed/seed.module';

const usePostgres = process.env.DB_TYPE === 'postgres';

mkdirSync(join(process.cwd(), 'data'), { recursive: true });

@Module({
  imports: [
    TypeOrmModule.forRoot(
      usePostgres
        ? {
            type: 'postgres',
            url: process.env.DATABASE_URL,
            autoLoadEntities: true,
            synchronize: true,
            ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
          }
        : {
            type: 'better-sqlite3',
            database: join(process.cwd(), 'data', 'hotel.sqlite'),
            autoLoadEntities: true,
            synchronize: true,
          },
    ),
    AuthModule,
    RoomsModule,
    ClientsModule,
    BookingsModule,
    AvailabilityModule,
    DashboardModule,
    SeedModule,
  ],
})
export class AppModule {}
