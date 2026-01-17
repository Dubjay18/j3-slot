import {
  IsString,
  IsOptional,
  IsUUID,
  IsNumber,
  IsPositive,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { PaymentStatus } from '@prisma/client';

export class CreatePaymentIntentDto {
  @ApiProperty({
    description: 'Booking UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  bookingId!: string;

  @ApiProperty({
    description: 'Payment method to use',
    example: 'card',
    required: false,
  })
  @IsString()
  @IsOptional()
  paymentMethod?: string;
}

export class RefundPaymentDto {
  @ApiProperty({
    description: 'Refund amount in cents (full refund if not provided)',
    example: 5000,
    required: false,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  amount?: number; // Partial refund amount, if not provided, full refund

  @ApiProperty({
    description: 'Reason for refund',
    example: 'Customer requested cancellation',
    required: false,
  })
  @IsString()
  @IsOptional()
  reason?: string;
}

export class PaymentWebhookDto {
  @ApiProperty({
    description: 'Webhook event type',
    example: 'charge.succeeded',
  })
  @IsString()
  type!: string;

  @ApiProperty({
    description: 'Transaction ID from payment provider',
    example: 'ch_1234567890',
  })
  @IsString()
  transactionId!: string;

  @ApiProperty({
    description: 'Payment status',
    enum: PaymentStatus,
    example: 'SUCCEEDED',
  })
  @IsEnum(PaymentStatus)
  status!: PaymentStatus;

  @ApiProperty({
    description: 'Payment amount in cents',
    example: 5000,
  })
  @IsNumber()
  @Type(() => Number)
  amount!: number;

  @ApiProperty({
    description: 'Booking UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsString()
  @IsOptional()
  bookingId?: string;
}

export interface PaymentIntent {
  id: string;
  clientSecret: string;
  amount: number;
  currency: string;
  status: string;
}
