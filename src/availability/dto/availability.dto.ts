import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  IsBoolean,
  IsUUID,
  Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { DayOfWeek } from '@prisma/client';

export class CreateAvailabilityDto {
  @ApiProperty({
    description: 'Day of week for availability',
    enum: DayOfWeek,
    example: 'MONDAY',
  })
  @IsEnum(DayOfWeek)
  dayOfWeek!: DayOfWeek;

  @ApiProperty({
    description: 'Start time in HH:mm format',
    example: '09:00',
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime must be in HH:mm format',
  })
  startTime!: string; // Format: "HH:mm"

  @ApiProperty({
    description: 'End time in HH:mm format',
    example: '17:00',
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime must be in HH:mm format',
  })
  endTime!: string; // Format: "HH:mm"

  @ApiProperty({
    description: 'Whether availability is recurring',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean;
}

export class UpdateAvailabilityDto {
  @ApiProperty({
    description: 'Start time in HH:mm format',
    example: '09:00',
    required: false,
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'startTime must be in HH:mm format',
  })
  @IsOptional()
  startTime?: string;

  @ApiProperty({
    description: 'End time in HH:mm format',
    example: '17:00',
    required: false,
  })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
    message: 'endTime must be in HH:mm format',
  })
  @IsOptional()
  endTime?: string;

  @ApiProperty({
    description: 'Whether availability is recurring',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isRecurring?: boolean;
}

export class CreateBlockedDateDto {
  @ApiProperty({
    description: 'Date to block (ISO 8601 format)',
    example: '2024-01-20',
  })
  @IsDateString()
  date!: string;

  @ApiProperty({
    description: 'Reason for blocking the date',
    example: 'Holiday',
    required: false,
  })
  @IsString()
  @IsOptional()
  reason?: string;
}

export class GetAvailableSlotsDto {
  @ApiProperty({
    description: 'Start date for availability search (ISO 8601 format)',
    example: '2024-01-20',
  })
  @IsDateString()
  startDate!: string;

  @ApiProperty({
    description: 'End date for availability search (ISO 8601 format)',
    example: '2024-01-31',
  })
  @IsDateString()
  endDate!: string;

  @ApiProperty({
    description: 'Filter by provider UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  providerId?: string;
}

export interface TimeSlot {
  startTime: Date;
  endTime: Date;
  available: boolean;
}

export interface DayAvailability {
  date: string;
  slots: TimeSlot[];
}
