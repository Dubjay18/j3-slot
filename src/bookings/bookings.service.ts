import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CreateBookingDto,
  UpdateBookingDto,
  BookingQueryDto,
} from './dto/booking.dto';
import {
  Booking,
  BookingStatus,
  Role,
  Prisma,
  Service,
  User,
} from '@prisma/client';

export type BookingWithRelations = Booking & {
  service: Service & {
    provider: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  };
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
};

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createBooking(
    createBookingDto: CreateBookingDto,
    userId: string,
  ): Promise<BookingWithRelations | BookingWithRelations[]> {
    const service = await this.prisma.service.findUnique({
      where: { id: createBookingDto.serviceId },
      include: { provider: true },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    if (!service.isActive) {
      throw new BadRequestException('Service is not available');
    }

    const startTime = new Date(createBookingDto.startTime);
    const endTime = new Date(startTime.getTime() + service.duration * 60000);

    // Check for past dates
    if (startTime < new Date()) {
      throw new BadRequestException('Cannot book in the past');
    }

    // For recurring bookings
    if (createBookingDto.isRecurring && createBookingDto.recurringCount) {
      const recurringGroupId = uuidv4();
      const bookings: BookingWithRelations[] = [];

      for (let i = 0; i < createBookingDto.recurringCount; i++) {
        const recurringStart = new Date(startTime);
        recurringStart.setDate(recurringStart.getDate() + i * 7); // Weekly recurring

        const recurringEnd = new Date(
          recurringStart.getTime() + service.duration * 60000,
        );

        // Check availability for each recurring slot
        const isAvailable = await this.checkAvailability(
          createBookingDto.serviceId,
          recurringStart,
          recurringEnd,
          service.capacity,
        );

        if (!isAvailable) {
          throw new ConflictException(
            `Time slot is not available for ${recurringStart.toISOString()}`,
          );
        }

        const booking = await this.prisma.booking.create({
          data: {
            userId,
            serviceId: createBookingDto.serviceId,
            startTime: recurringStart,
            endTime: recurringEnd,
            totalPrice: service.price,
            notes: createBookingDto.notes,
            isRecurring: true,
            recurringGroupId,
          },
          include: {
            service: {
              include: {
                provider: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    email: true,
                  },
                },
              },
            },
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        });

        bookings.push(booking);
      }

      // Send confirmation for each recurring booking
      for (const booking of bookings) {
        await this.notificationsService.sendBookingConfirmation({ booking });
      }

      return bookings;
    }

    // Single booking
    const isAvailable = await this.checkAvailability(
      createBookingDto.serviceId,
      startTime,
      endTime,
      service.capacity,
    );

    if (!isAvailable) {
      throw new ConflictException('Time slot is not available');
    }

    const booking = await this.prisma.booking.create({
      data: {
        userId,
        serviceId: createBookingDto.serviceId,
        startTime,
        endTime,
        totalPrice: service.price,
        notes: createBookingDto.notes,
      },
      include: {
        service: {
          include: {
            provider: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Send booking confirmation email
    await this.notificationsService.sendBookingConfirmation({ booking });

    return booking;
  }

  async findUserBookings(
    userId: string,
    query: BookingQueryDto,
  ): Promise<{ bookings: BookingWithRelations[]; total: number }> {
    const where: Prisma.BookingWhereInput = { userId };

    this.applyQueryFilters(where, query);

    const [bookings, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        skip: query.skip ?? 0,
        take: query.take ?? 10,
        include: {
          service: {
            include: {
              provider: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: { startTime: 'desc' },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return { bookings, total };
  }

  async findProviderBookings(
    providerId: string,
    query: BookingQueryDto,
  ): Promise<{ bookings: BookingWithRelations[]; total: number }> {
    const where: Prisma.BookingWhereInput = {
      service: { providerId },
    };

    this.applyQueryFilters(where, query);

    const [bookings, total] = await Promise.all([
      this.prisma.booking.findMany({
        where,
        skip: query.skip ?? 0,
        take: query.take ?? 10,
        include: {
          service: {
            include: {
              provider: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: { startTime: 'desc' },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return { bookings, total };
  }

  async findBookingById(
    id: string,
    userId: string,
    userRole: Role,
  ): Promise<BookingWithRelations> {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        service: {
          include: {
            provider: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Check access: user can see their own bookings, providers can see their service bookings
    if (
      userRole !== Role.ADMIN &&
      booking.userId !== userId &&
      booking.service.provider.id !== userId
    ) {
      throw new ForbiddenException('You do not have access to this booking');
    }

    return booking;
  }

  async updateBooking(
    id: string,
    updateBookingDto: UpdateBookingDto,
    userId: string,
    userRole: Role,
  ): Promise<BookingWithRelations> {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        service: {
          include: {
            provider: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Check permissions
    const isOwner = booking.userId === userId;
    const isProvider = booking.service.provider.id === userId;
    const isAdmin = userRole === Role.ADMIN;

    if (!isOwner && !isProvider && !isAdmin) {
      throw new ForbiddenException('You cannot update this booking');
    }

    // Only provider/admin can change status
    if (updateBookingDto.status && !isProvider && !isAdmin) {
      throw new ForbiddenException(
        'Only the provider can update booking status',
      );
    }

    // Validate status transitions
    if (updateBookingDto.status) {
      this.validateStatusTransition(booking.status, updateBookingDto.status);
    }

    // If updating time, check availability
    if (updateBookingDto.startTime) {
      const newStartTime = new Date(updateBookingDto.startTime);
      const newEndTime = new Date(
        newStartTime.getTime() + booking.service.duration * 60000,
      );

      if (newStartTime < new Date()) {
        throw new BadRequestException('Cannot reschedule to a past time');
      }

      const isAvailable = await this.checkAvailability(
        booking.serviceId,
        newStartTime,
        newEndTime,
        booking.service.capacity,
        id, // Exclude current booking from check
      );

      if (!isAvailable) {
        throw new ConflictException('New time slot is not available');
      }
    }

    const updatedBooking = await this.prisma.booking.update({
      where: { id },
      data: {
        ...updateBookingDto,
        startTime: updateBookingDto.startTime
          ? new Date(updateBookingDto.startTime)
          : undefined,
        endTime: updateBookingDto.startTime
          ? new Date(
              new Date(updateBookingDto.startTime).getTime() +
                booking.service.duration * 60000,
            )
          : undefined,
      },
      include: {
        service: {
          include: {
            provider: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    return updatedBooking;
  }

  async cancelBooking(
    id: string,
    userId: string,
    userRole: Role,
  ): Promise<BookingWithRelations> {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        service: {
          include: {
            provider: true,
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    const isOwner = booking.userId === userId;
    const isProvider = booking.service.provider.id === userId;
    const isAdmin = userRole === Role.ADMIN;

    if (!isOwner && !isProvider && !isAdmin) {
      throw new ForbiddenException('You cannot cancel this booking');
    }

    if (booking.status === BookingStatus.CANCELLED) {
      throw new BadRequestException('Booking is already cancelled');
    }

    if (booking.status === BookingStatus.COMPLETED) {
      throw new BadRequestException('Cannot cancel a completed booking');
    }

    const cancelledBooking = await this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: {
        service: {
          include: {
            provider: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    // Send cancellation email
    const cancelledByProvider = isProvider || isAdmin;
    await this.notificationsService.sendBookingCancellation(
      { booking: cancelledBooking },
      cancelledByProvider,
    );

    return cancelledBooking;
  }

  private async checkAvailability(
    serviceId: string,
    startTime: Date,
    endTime: Date,
    capacity: number,
    excludeBookingId?: string,
  ): Promise<boolean> {
    const where: Prisma.BookingWhereInput = {
      serviceId,
      status: {
        in: [BookingStatus.PENDING, BookingStatus.CONFIRMED],
      },
      OR: [
        {
          AND: [
            { startTime: { lte: startTime } },
            { endTime: { gt: startTime } },
          ],
        },
        {
          AND: [{ startTime: { lt: endTime } }, { endTime: { gte: endTime } }],
        },
        {
          AND: [
            { startTime: { gte: startTime } },
            { endTime: { lte: endTime } },
          ],
        },
      ],
    };

    if (excludeBookingId) {
      where.id = { not: excludeBookingId };
    }

    const overlappingBookings = await this.prisma.booking.count({ where });

    return overlappingBookings < capacity;
  }

  private validateStatusTransition(
    currentStatus: BookingStatus,
    newStatus: BookingStatus,
  ): void {
    const validTransitions: Record<BookingStatus, BookingStatus[]> = {
      [BookingStatus.PENDING]: [
        BookingStatus.CONFIRMED,
        BookingStatus.CANCELLED,
      ],
      [BookingStatus.CONFIRMED]: [
        BookingStatus.COMPLETED,
        BookingStatus.CANCELLED,
      ],
      [BookingStatus.CANCELLED]: [],
      [BookingStatus.COMPLETED]: [],
    };

    if (!validTransitions[currentStatus].includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  private applyQueryFilters(
    where: Prisma.BookingWhereInput,
    query: BookingQueryDto,
  ): void {
    if (query.serviceId) {
      where.serviceId = query.serviceId;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.startDate) {
      where.startTime = {
        ...((where.startTime as Prisma.DateTimeFilter) || {}),
        gte: new Date(query.startDate),
      };
    }

    if (query.endDate) {
      where.startTime = {
        ...((where.startTime as Prisma.DateTimeFilter) || {}),
        lte: new Date(query.endDate),
      };
    }
  }
}
