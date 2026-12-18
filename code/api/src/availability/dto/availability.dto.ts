import { IsInt, IsOptional, Matches, Min } from 'class-validator';

export class AvailabilityQueryDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checkIn: string;

  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checkOut: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  guests?: number;
}
