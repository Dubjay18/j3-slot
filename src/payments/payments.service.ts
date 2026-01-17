import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePaymentIntentDto,
  RefundPaymentDto,
  PaymentWebhookDto,
  PaymentIntent,
} from './dto/payment.dto';
import { Payment, PaymentStatus, BookingStatus, Role } from '@prisma/client';

export type PaymentWithBooking = Payment & {
  booking: {
    id: string;
    userId: string;
    status: BookingStatus;
    service: {
      providerId: string;
    };
  };
};

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async createPaymentIntent(
    createPaymentIntentDto: CreatePaymentIntentDto,
    userId: string,
  ): Promise<PaymentIntent> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: createPaymentIntentDto.bookingId },
      include: { payment: true },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenException('You can only pay for your own bookings');
    }

    if (booking.payment) {
      throw new BadRequestException('Payment already exists for this booking');
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Cannot pay for a cancelled booking');
    }

    // In a real implementation, you would use Stripe or another payment provider
    // This is a simulated payment intent
    const transactionId = `pi_${uuidv4().replace(/-/g, '')}`;
    const clientSecret = `${transactionId}_secret_${uuidv4().replace(/-/g, '')}`;

    // Create payment record
    await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount: booking.totalPrice,
        status: PaymentStatus.PENDING,
        paymentMethod: createPaymentIntentDto.paymentMethod ?? 'card',
        transactionId,
      },
    });

    return {
      id: transactionId,
      clientSecret,
      amount: Number(booking.totalPrice) * 100, // Stripe uses cents
      currency: 'usd',
      status: 'requires_payment_method',
    };
  }

  async getPaymentByBookingId(
    bookingId: string,
    userId: string,
    userRole: Role,
  ): Promise<PaymentWithBooking> {
    const payment = await this.prisma.payment.findUnique({
      where: { bookingId },
      include: {
        booking: {
          select: {
            id: true,
            userId: true,
            status: true,
            service: {
              select: {
                providerId: true,
              },
            },
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // Check access
    const isOwner = payment.booking.userId === userId;
    const isProvider = payment.booking.service.providerId === userId;
    const isAdmin = userRole === Role.ADMIN;

    if (!isOwner && !isProvider && !isAdmin) {
      throw new ForbiddenException('You do not have access to this payment');
    }

    return payment;
  }

  async handleWebhook(
    webhookDto: PaymentWebhookDto,
  ): Promise<{ received: boolean }> {
    this.logger.log(`Received webhook: ${webhookDto.type}`);

    const payment = await this.prisma.payment.findUnique({
      where: { transactionId: webhookDto.transactionId },
      include: { booking: true },
    });

    if (!payment) {
      this.logger.warn(
        `Payment not found for transaction: ${webhookDto.transactionId}`,
      );
      return { received: true };
    }

    switch (webhookDto.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSuccess(payment.id, payment.booking.id);
        break;

      case 'payment_intent.payment_failed':
        await this.handlePaymentFailure(payment.id);
        break;

      case 'charge.refunded':
        await this.handleRefundComplete(payment.id, webhookDto.amount);
        break;

      default:
        this.logger.log(`Unhandled webhook type: ${webhookDto.type}`);
    }

    return { received: true };
  }

  async refundPayment(
    bookingId: string,
    refundDto: RefundPaymentDto,
    userId: string,
    userRole: Role,
  ): Promise<Payment> {
    const payment = await this.prisma.payment.findUnique({
      where: { bookingId },
      include: {
        booking: {
          include: {
            service: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    // Only provider or admin can refund
    const isProvider = payment.booking.service.providerId === userId;
    const isAdmin = userRole === Role.ADMIN;

    if (!isProvider && !isAdmin) {
      throw new ForbiddenException(
        'Only the provider or admin can process refunds',
      );
    }

    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException('Can only refund completed payments');
    }

    const refundAmount = refundDto.amount ?? Number(payment.amount);

    if (refundAmount > Number(payment.amount)) {
      throw new BadRequestException('Refund amount exceeds payment amount');
    }

    // In a real implementation, you would call Stripe's refund API
    // This is a simulated refund

    const updatedPayment = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.REFUNDED,
        refundAmount: refundAmount,
        refundReason: refundDto.reason,
      },
    });

    // Cancel the booking if fully refunded
    if (refundAmount === Number(payment.amount)) {
      await this.prisma.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED },
      });
    }

    return updatedPayment;
  }

  private async handlePaymentSuccess(
    paymentId: string,
    bookingId: string,
  ): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.COMPLETED },
      }),
      this.prisma.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CONFIRMED },
      }),
    ]);

    this.logger.log(`Payment ${paymentId} completed successfully`);
  }

  private async handlePaymentFailure(paymentId: string): Promise<void> {
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.FAILED },
    });

    this.logger.log(`Payment ${paymentId} failed`);
  }

  private async handleRefundComplete(
    paymentId: string,
    amount: number,
  ): Promise<void> {
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: PaymentStatus.REFUNDED,
        refundAmount: amount,
      },
    });

    this.logger.log(`Payment ${paymentId} refunded`);
  }
}
