import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Room, RoomCategory } from './room.entity';
import { RoomsService } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { RolesGuard } from '../auth/roles.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Room, RoomCategory])],
  providers: [RoomsService, RolesGuard],
  controllers: [RoomsController],
  exports: [RoomsService, TypeOrmModule],
})
export class RoomsModule {}
