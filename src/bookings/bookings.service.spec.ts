import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BookingStatus, Role } from '@prisma/client';

describe('BookingsService', () => {
  let service: BookingsService;
  let prismaService: jest.Mocked<PrismaService>;
  let notificationsService: jest.Mocked<NotificationsService>;

  const mockService = {
    id: 'service-id-1',
    name: 'Test Service',
    description: 'A test service',
    duration: 60,
    price: 100,
    capacity: 1,
    isActive: true,
    categoryId: 'category-id-1',
    providerId: 'provider-id-1',
    provider: {
      id: 'provider-id-1',
      firstName: 'Provider',
      lastName: 'User',
      email: 'provider@example.com',
    },
  };

  const mockUser = {
    id: 'user-id-1',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
  };

  const mockBooking = {
    id: 'booking-id-1',
    userId: 'user-id-1',
    serviceId: 'service-id-1',
    startTime: new Date('2025-02-01T10:00:00Z'),
    endTime: new Date('2025-02-01T11:00:00Z'),
    status: BookingStatus.PENDING,
    totalPrice: 100,
    notes: 'Test booking',
    isRecurring: false,
    recurringGroupId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    service: mockService,
    user: mockUser,
  };

  beforeEach(async () => {
    const mockPrismaService = {
      service: {
        findUnique: jest.fn(),
      },
      booking: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
    };

    const mockNotificationsService = {
      sendBookingConfirmation: jest.fn(),
      sendBookingCancellation: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: NotificationsService, useValue: mockNotificationsService },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
    prismaService = module.get(PrismaService);
    notificationsService = module.get(NotificationsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createBooking', () => {
    const createBookingDto = {
      serviceId: 'service-id-1',
      startTime: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
      notes: 'Test booking',
    };

    it('should create a booking successfully', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );
      (prismaService.booking.count as jest.Mock).mockResolvedValue(0);
      (prismaService.booking.create as jest.Mock).mockResolvedValue(
        mockBooking,
      );
      (
        notificationsService.sendBookingConfirmation as jest.Mock
      ).mockResolvedValue(true);

      const result = await service.createBooking(createBookingDto, 'user-id-1');

      expect(result).toEqual(mockBooking);
      expect(notificationsService.sendBookingConfirmation).toHaveBeenCalled();
    });

    it('should throw NotFoundException if service not found', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.createBooking(createBookingDto, 'user-id-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if service is inactive', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue({
        ...mockService,
        isActive: false,
      });

      await expect(
        service.createBooking(createBookingDto, 'user-id-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for past booking time', async () => {
      const pastBookingDto = {
        ...createBookingDto,
        startTime: new Date(Date.now() - 86400000).toISOString(), // Yesterday
      };
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );

      await expect(
        service.createBooking(pastBookingDto, 'user-id-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException if slot is not available', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );
      (prismaService.booking.count as jest.Mock).mockResolvedValue(1); // Slot taken

      await expect(
        service.createBooking(createBookingDto, 'user-id-1'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findUserBookings', () => {
    it('should return user bookings', async () => {
      (prismaService.booking.findMany as jest.Mock).mockResolvedValue([
        mockBooking,
      ]);
      (prismaService.booking.count as jest.Mock).mockResolvedValue(1);

      const result = await service.findUserBookings('user-id-1', {});

      expect(result.bookings).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('findProviderBookings', () => {
    it('should return provider bookings', async () => {
      (prismaService.booking.findMany as jest.Mock).mockResolvedValue([
        mockBooking,
      ]);
      (prismaService.booking.count as jest.Mock).mockResolvedValue(1);

      const result = await service.findProviderBookings('provider-id-1', {});

      expect(result.bookings).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('findBookingById', () => {
    it('should return booking for owner', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        mockBooking,
      );

      const result = await service.findBookingById(
        'booking-id-1',
        'user-id-1',
        Role.CUSTOMER,
      );

      expect(result).toEqual(mockBooking);
    });

    it('should return booking for provider', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        mockBooking,
      );

      const result = await service.findBookingById(
        'booking-id-1',
        'provider-id-1',
        Role.PROVIDER,
      );

      expect(result).toEqual(mockBooking);
    });

    it('should return booking for admin', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        mockBooking,
      );

      const result = await service.findBookingById(
        'booking-id-1',
        'other-user',
        Role.ADMIN,
      );

      expect(result).toEqual(mockBooking);
    });

    it('should throw NotFoundException if booking not found', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.findBookingById('invalid-id', 'user-id-1', Role.CUSTOMER),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for unauthorized user', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        mockBooking,
      );

      await expect(
        service.findBookingById('booking-id-1', 'other-user', Role.CUSTOMER),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('cancelBooking', () => {
    it('should cancel booking for owner', async () => {
      const bookingWithProvider = {
        ...mockBooking,
        service: { ...mockService, provider: { id: 'provider-id-1' } },
      };
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        bookingWithProvider,
      );
      (prismaService.booking.update as jest.Mock).mockResolvedValue({
        ...mockBooking,
        status: BookingStatus.CANCELLED,
      });
      (
        notificationsService.sendBookingCancellation as jest.Mock
      ).mockResolvedValue(true);

      const result = await service.cancelBooking(
        'booking-id-1',
        'user-id-1',
        Role.CUSTOMER,
      );

      expect(result.status).toBe(BookingStatus.CANCELLED);
      expect(notificationsService.sendBookingCancellation).toHaveBeenCalled();
    });

    it('should throw NotFoundException if booking not found', async () => {
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.cancelBooking('invalid-id', 'user-id-1', Role.CUSTOMER),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for unauthorized user', async () => {
      const bookingWithProvider = {
        ...mockBooking,
        service: { ...mockService, provider: { id: 'provider-id-1' } },
      };
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        bookingWithProvider,
      );

      await expect(
        service.cancelBooking('booking-id-1', 'other-user', Role.CUSTOMER),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException if already cancelled', async () => {
      const cancelledBooking = {
        ...mockBooking,
        status: BookingStatus.CANCELLED,
        service: { ...mockService, provider: { id: 'provider-id-1' } },
      };
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        cancelledBooking,
      );

      await expect(
        service.cancelBooking('booking-id-1', 'user-id-1', Role.CUSTOMER),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if booking is completed', async () => {
      const completedBooking = {
        ...mockBooking,
        status: BookingStatus.COMPLETED,
        service: { ...mockService, provider: { id: 'provider-id-1' } },
      };
      (prismaService.booking.findUnique as jest.Mock).mockResolvedValue(
        completedBooking,
      );

      await expect(
        service.cancelBooking('booking-id-1', 'user-id-1', Role.CUSTOMER),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
