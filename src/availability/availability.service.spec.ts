import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import { PrismaService } from '../prisma/prisma.service';
import { DayOfWeek, BookingStatus } from '@prisma/client';

describe('AvailabilityService', () => {
  let service: AvailabilityService;
  let prismaService: jest.Mocked<PrismaService>;

  const mockProvider = {
    id: 'provider-id-1',
    firstName: 'John',
    lastName: 'Provider',
    email: 'provider@example.com',
  };

  const mockService = {
    id: 'service-id-1',
    name: 'Test Service',
    duration: 60,
    capacity: 1,
    providerId: 'provider-id-1',
    provider: mockProvider,
  };

  const mockAvailability = {
    id: 'availability-id-1',
    providerId: 'provider-id-1',
    dayOfWeek: DayOfWeek.MONDAY,
    startTime: '09:00',
    endTime: '17:00',
    isRecurring: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockBlockedDate = {
    id: 'blocked-id-1',
    providerId: 'provider-id-1',
    date: new Date('2025-02-15'),
    reason: 'Holiday',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockPrismaService = {
      availability: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      blockedDate: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
      },
      service: {
        findUnique: jest.fn(),
      },
      booking: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvailabilityService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<AvailabilityService>(AvailabilityService);
    prismaService = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createAvailability', () => {
    const createDto = {
      dayOfWeek: DayOfWeek.MONDAY,
      startTime: '09:00',
      endTime: '17:00',
    };

    it('should create availability successfully', async () => {
      (prismaService.availability.findFirst as jest.Mock).mockResolvedValue(
        null,
      );
      (prismaService.availability.create as jest.Mock).mockResolvedValue(
        mockAvailability,
      );

      const result = await service.createAvailability(
        createDto,
        'provider-id-1',
      );

      expect(result).toEqual(mockAvailability);
    });

    it('should throw BadRequestException if start time is after end time', async () => {
      const invalidDto = {
        dayOfWeek: DayOfWeek.MONDAY,
        startTime: '17:00',
        endTime: '09:00',
      };

      await expect(
        service.createAvailability(invalidDto, 'provider-id-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw ConflictException for overlapping availability', async () => {
      (prismaService.availability.findFirst as jest.Mock).mockResolvedValue(
        mockAvailability,
      );

      await expect(
        service.createAvailability(createDto, 'provider-id-1'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findProviderAvailability', () => {
    it('should return provider availability', async () => {
      (prismaService.availability.findMany as jest.Mock).mockResolvedValue([
        mockAvailability,
      ]);

      const result = await service.findProviderAvailability('provider-id-1');

      expect(result).toHaveLength(1);
    });
  });

  describe('updateAvailability', () => {
    it('should update availability', async () => {
      const updateDto = { startTime: '10:00' };
      (prismaService.availability.findUnique as jest.Mock).mockResolvedValue(
        mockAvailability,
      );
      (prismaService.availability.update as jest.Mock).mockResolvedValue({
        ...mockAvailability,
        ...updateDto,
      });

      const result = await service.updateAvailability(
        'availability-id-1',
        updateDto,
        'provider-id-1',
      );

      expect(result.startTime).toBe('10:00');
    });

    it('should throw NotFoundException if availability not found', async () => {
      (prismaService.availability.findUnique as jest.Mock).mockResolvedValue(
        null,
      );

      await expect(
        service.updateAvailability('invalid-id', {}, 'provider-id-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for wrong provider', async () => {
      (prismaService.availability.findUnique as jest.Mock).mockResolvedValue(
        mockAvailability,
      );

      await expect(
        service.updateAvailability('availability-id-1', {}, 'other-provider'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteAvailability', () => {
    it('should delete availability', async () => {
      (prismaService.availability.findUnique as jest.Mock).mockResolvedValue(
        mockAvailability,
      );
      (prismaService.availability.delete as jest.Mock).mockResolvedValue(
        mockAvailability,
      );

      const result = await service.deleteAvailability(
        'availability-id-1',
        'provider-id-1',
      );

      expect(result.message).toContain('deleted');
    });
  });

  describe('createBlockedDate', () => {
    const createDto = {
      date: '2025-02-15',
      reason: 'Holiday',
    };

    it('should create blocked date', async () => {
      (prismaService.blockedDate.findUnique as jest.Mock).mockResolvedValue(
        null,
      );
      (prismaService.blockedDate.create as jest.Mock).mockResolvedValue(
        mockBlockedDate,
      );

      const result = await service.createBlockedDate(
        createDto,
        'provider-id-1',
      );

      expect(result).toEqual(mockBlockedDate);
    });

    it('should throw ConflictException if date already blocked', async () => {
      (prismaService.blockedDate.findUnique as jest.Mock).mockResolvedValue(
        mockBlockedDate,
      );

      await expect(
        service.createBlockedDate(createDto, 'provider-id-1'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findProviderBlockedDates', () => {
    it('should return provider blocked dates', async () => {
      (prismaService.blockedDate.findMany as jest.Mock).mockResolvedValue([
        mockBlockedDate,
      ]);

      const result = await service.findProviderBlockedDates('provider-id-1');

      expect(result).toHaveLength(1);
    });
  });

  describe('deleteBlockedDate', () => {
    it('should delete blocked date', async () => {
      (prismaService.blockedDate.findUnique as jest.Mock).mockResolvedValue(
        mockBlockedDate,
      );
      (prismaService.blockedDate.delete as jest.Mock).mockResolvedValue(
        mockBlockedDate,
      );

      const result = await service.deleteBlockedDate(
        'blocked-id-1',
        'provider-id-1',
      );

      expect(result.message).toContain('deleted');
    });
  });

  describe('getAvailableSlots', () => {
    it('should return available slots for a service', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() + 1);
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 7);

      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );
      (prismaService.availability.findMany as jest.Mock).mockResolvedValue([
        mockAvailability,
      ]);
      (prismaService.blockedDate.findMany as jest.Mock).mockResolvedValue([]);
      (prismaService.booking.findMany as jest.Mock).mockResolvedValue([]);

      const result = await service.getAvailableSlots('service-id-1', {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });

      expect(Array.isArray(result)).toBe(true);
    });

    it('should throw NotFoundException if service not found', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.getAvailableSlots('invalid-id', {
          startDate: new Date().toISOString(),
          endDate: new Date().toISOString(),
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
