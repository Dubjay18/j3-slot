import {
  IsString,
  IsOptional,
  IsUUID,
  IsDateString,
  IsEnum,
  IsBoolean,
  IsNumber,
  Min,
  IsPositive,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { BookingStatus } from '@prisma/client';

export class CreateBookingDto {
  @ApiProperty({
    description: 'Service UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  serviceId!: string;

  @ApiProperty({
    description: 'Booking start time (ISO 8601 format)',
    example: '2024-01-20T10:00:00Z',
  })
  @IsDateString()
  startTime!: string;

  @ApiProperty({
    description: 'Additional notes for the booking',
    example: 'Please bring your own supplies',
    required: false,
  })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({
    description: 'Whether this is a recurring booking',
    example: false,
    required: false,
  })
  // For recurring bookings
  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean;

  @ApiProperty({
    description: 'Number of recurring instances',
    example: 4,
    required: false,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  recurringCount?: number; // Number of recurring instances
}

export class UpdateBookingDto {
  @ApiProperty({
    description: 'New start time (ISO 8601 format)',
    example: '2024-01-20T14:00:00Z',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  startTime?: string;

  @ApiProperty({
    description: 'Updated notes',
    example: 'Time changed due to availability',
    required: false,
  })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({
    description: 'Booking status',
    enum: BookingStatus,
    example: 'CONFIRMED',
    required: false,
  })
  @IsEnum(BookingStatus)
  @IsOptional()
  status?: BookingStatus;
}

export class BookingQueryDto {
  @ApiProperty({
    description: 'Number of records to skip (pagination)',
    example: 0,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  skip?: number;

  @ApiProperty({
    description: 'Number of records to take (pagination)',
    example: 10,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsPositive()
  take?: number;

  @ApiProperty({
    description: 'Filter by service UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  serviceId?: string;

  @ApiProperty({
    description: 'Filter by booking status',
    enum: BookingStatus,
    example: 'CONFIRMED',
    required: false,
  })
  @IsEnum(BookingStatus)
  @IsOptional()
  status?: BookingStatus;

  @ApiProperty({
    description: 'Filter by start date (ISO 8601 format)',
    example: '2024-01-20T00:00:00Z',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiProperty({
    description: 'Filter by end date (ISO 8601 format)',
    example: '2024-01-31T23:59:59Z',
    required: false,
  })
  @IsDateString()
  @IsOptional()
  endDate?: string;
}

export class ConfirmBookingDto {
  @ApiProperty({
    description: 'Booking status to confirm',
    enum: BookingStatus,
    example: 'CONFIRMED',
  })
  @IsEnum(BookingStatus)
  status!: BookingStatus;
}
