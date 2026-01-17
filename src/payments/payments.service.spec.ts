import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentsService } from './payments.service';
import { PrismaService } from '../prisma/prisma.service';
import { BookingStatus, PaymentStatus, Role } from '@prisma/client';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let prismaService: jest.Mocked<PrismaService>;

  const mockBooking = {
    id: 'booking-id-1',
    userId: 'user-id-1',
    serviceId: 'service-id-1',
    startTime: new Date(),
    endTime: new Date(),
    status: BookingStatus.PENDING,
    totalPrice: 100,
    notes: null,
    payment: null,
    service: {
      providerId: 'provider-id-1',
    },
  };

  const mockPayment = {
    id: 'payment-id-1',
    bookingId: 'booking-id-1',
    amount: 100,
    status: PaymentStatus.PENDING,
    paymentMethod: 'card',
    transactionId: 'pi_test123',
    refundAmount: null,
    refundReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    booking: mockBooking,
  };

  beforeEach(async () => {
    const mockPrismaService = {
      booking: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      payment: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const mockConfigService = {
      get: jest.fn().mockReturnValue('test-value'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
    prismaService = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createPaymentIntent', () => {
    it('should create a payment intent', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        mockBooking,
      );
      (prismaService.payment.create as jest.Mock).mockResolvedValue(
        mockPayment,
      );

      const result = await service.createPaymentIntent(
        { bookingId: 'booking-id-1' },
        'user-id-1',
      );

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('clientSecret');
      expect(result).toHaveProperty('amount');
      expect(result).toHaveProperty('currency', 'usd');
    });

    it('should throw NotFoundException if booking not found', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.createPaymentIntent({ bookingId: 'invalid-id' }, 'user-id-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        mockBooking,
      );

      await expect(
        service.createPaymentIntent(
          { bookingId: 'booking-id-1' },
          'other-user',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException if payment already exists', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue({
        ...mockBooking,
        payment: mockPayment,
      });

      await expect(
        service.createPaymentIntent({ bookingId: 'booking-id-1' }, 'user-id-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for cancelled booking', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue({
        ...mockBooking,
        status: BookingStatus.CANCELLED,
      });

      await expect(
        service.createPaymentIntent({ bookingId: 'booking-id-1' }, 'user-id-1'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getPaymentByBookingId', () => {
    it('should return payment for owner', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        mockPayment,
      );

      const result = await service.getPaymentByBookingId(
        'booking-id-1',
        'user-id-1',
        Role.CUSTOMER,
      );

      expect(result).toEqual(mockPayment);
    });

    it('should return payment for provider', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        mockPayment,
      );

      const result = await service.getPaymentByBookingId(
        'booking-id-1',
        'provider-id-1',
        Role.PROVIDER,
      );

      expect(result).toEqual(mockPayment);
    });

    it('should return payment for admin', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        mockPayment,
      );

      const result = await service.getPaymentByBookingId(
        'booking-id-1',
        'admin-id',
        Role.ADMIN,
      );

      expect(result).toEqual(mockPayment);
    });

    it('should throw NotFoundException if payment not found', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.getPaymentByBookingId('invalid-id', 'user-id-1', Role.CUSTOMER),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for unauthorized user', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        mockPayment,
      );

      await expect(
        service.getPaymentByBookingId(
          'booking-id-1',
          'other-user',
          Role.CUSTOMER,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('refundPayment', () => {
    const completedPayment = {
      ...mockPayment,
      status: PaymentStatus.COMPLETED,
      booking: {
        ...mockBooking,
        service: { providerId: 'provider-id-1' },
      },
    };

    it('should refund payment as provider', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        completedPayment,
      );
      (prismaService.payment.update as jest.Mock).mockResolvedValue({
        ...completedPayment,
        status: PaymentStatus.REFUNDED,
        refundAmount: 100,
      });
      (prismaService.booking.update as jest.Mock).mockResolvedValue({
        ...mockBooking,
        status: BookingStatus.CANCELLED,
      });

      const result = await service.refundPayment(
        'booking-id-1',
        { reason: 'Customer request' },
        'provider-id-1',
        Role.PROVIDER,
      );

      expect(result.status).toBe(PaymentStatus.REFUNDED);
    });

    it('should refund payment as admin', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        completedPayment,
      );
      (prismaService.payment.update as jest.Mock).mockResolvedValue({
        ...completedPayment,
        status: PaymentStatus.REFUNDED,
      });
      (prismaService.booking.update as jest.Mock).mockResolvedValue({
        ...mockBooking,
        status: BookingStatus.CANCELLED,
      });

      const result = await service.refundPayment(
        'booking-id-1',
        {},
        'admin-id',
        Role.ADMIN,
      );

      expect(result.status).toBe(PaymentStatus.REFUNDED);
    });

    it('should throw ForbiddenException for customer', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        completedPayment,
      );

      await expect(
        service.refundPayment('booking-id-1', {}, 'user-id-1', Role.CUSTOMER),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException for non-completed payment', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue({
        ...mockPayment,
        booking: {
          ...mockBooking,
          service: { providerId: 'provider-id-1' },
        },
      });

      await expect(
        service.refundPayment(
          'booking-id-1',
          {},
          'provider-id-1',
          Role.PROVIDER,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if refund exceeds payment', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        completedPayment,
      );

      await expect(
        service.refundPayment(
          'booking-id-1',
          { amount: 500 },
          'provider-id-1',
          Role.PROVIDER,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('handleWebhook', () => {
    it('should handle payment success webhook', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        mockPayment,
      );
      (prismaService.$transaction as jest.Mock).mockResolvedValue([
        { ...mockPayment, status: PaymentStatus.COMPLETED },
        { ...mockBooking, status: BookingStatus.CONFIRMED },
      ]);

      const result = await service.handleWebhook({
        type: 'payment_intent.succeeded',
        transactionId: 'pi_test123',
        status: PaymentStatus.COMPLETED,
        amount: 100,
      });

      expect(result.received).toBe(true);
    });

    it('should handle payment failed webhook', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(
        mockPayment,
      );
      (prismaService.payment.update as jest.Mock).mockResolvedValue({
        ...mockPayment,
        status: PaymentStatus.FAILED,
      });

      const result = await service.handleWebhook({
        type: 'payment_intent.payment_failed',
        transactionId: 'pi_test123',
        status: PaymentStatus.FAILED,
        amount: 100,
      });

      expect(result.received).toBe(true);
    });

    it('should return received true for unknown transaction', async () => {
      (prismaService.payment.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await service.handleWebhook({
        type: 'payment_intent.succeeded',
        transactionId: 'unknown',
        status: PaymentStatus.COMPLETED,
        amount: 100,
      });

      expect(result.received).toBe(true);
    });
  });
});
