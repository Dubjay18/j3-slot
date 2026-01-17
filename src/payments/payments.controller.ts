import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
  Headers,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService, PaymentWithBooking } from './payments.service';
import {
  CreatePaymentIntentDto,
  RefundPaymentDto,
  PaymentWebhookDto,
  PaymentIntent,
} from './dto/payment.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { User, Payment } from '@prisma/client';
import { Role } from '@prisma/client';

@Controller('payments')
@ApiTags('Payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('intent')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create payment intent' })
  async createPaymentIntent(
    @Body() createPaymentIntentDto: CreatePaymentIntentDto,
    @CurrentUser() user: User,
  ): Promise<PaymentIntent> {
    return this.paymentsService.createPaymentIntent(
      createPaymentIntentDto,
      user.id,
    );
  }

  @Get(':bookingId')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get payment for booking' })
  async getPaymentByBookingId(
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @CurrentUser() user: User,
  ): Promise<PaymentWithBooking> {
    return this.paymentsService.getPaymentByBookingId(
      bookingId,
      user.id,
      user.role,
    );
  }

  @Post(':bookingId/refund')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Refund payment' })
  async refundPayment(
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Body() refundDto: RefundPaymentDto,
    @CurrentUser() user: User,
  ): Promise<Payment> {
    return this.paymentsService.refundPayment(
      bookingId,
      refundDto,
      user.id,
      user.role,
    );
  }

  @Public()
  @Post('webhook')
  @ApiOperation({ summary: 'Stripe webhook handler' })
  async handleWebhook(
    @Body() webhookDto: PaymentWebhookDto,
    @Headers('stripe-signature') _signature: string,
    @Req() _req: Request,
  ): Promise<{ received: boolean }> {
    // In production, you would verify the webhook signature here
    // using the raw body and the Stripe webhook secret
    return this.paymentsService.handleWebhook(webhookDto);
  }
}
