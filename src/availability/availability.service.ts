import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateAvailabilityDto,
  UpdateAvailabilityDto,
  CreateBlockedDateDto,
  GetAvailableSlotsDto,
  TimeSlot,
  DayAvailability,
} from './dto/availability.dto';
import {
  Availability,
  BlockedDate,
  DayOfWeek,
  BookingStatus,
} from '@prisma/client';

const DAY_OF_WEEK_MAP: Record<number, DayOfWeek> = {
  0: DayOfWeek.SUNDAY,
  1: DayOfWeek.MONDAY,
  2: DayOfWeek.TUESDAY,
  3: DayOfWeek.WEDNESDAY,
  4: DayOfWeek.THURSDAY,
  5: DayOfWeek.FRIDAY,
  6: DayOfWeek.SATURDAY,
};

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  // Availability CRUD
  async createAvailability(
    createAvailabilityDto: CreateAvailabilityDto,
    providerId: string,
  ): Promise<Availability> {
    // Validate time range
    if (createAvailabilityDto.startTime >= createAvailabilityDto.endTime) {
      throw new BadRequestException('Start time must be before end time');
    }

    // Check for overlapping availability
    const existing = await this.prisma.availability.findFirst({
      where: {
        providerId,
        dayOfWeek: createAvailabilityDto.dayOfWeek,
        OR: [
          {
            AND: [
              { startTime: { lte: createAvailabilityDto.startTime } },
              { endTime: { gt: createAvailabilityDto.startTime } },
            ],
          },
          {
            AND: [
              { startTime: { lt: createAvailabilityDto.endTime } },
              { endTime: { gte: createAvailabilityDto.endTime } },
            ],
          },
        ],
      },
    });

    if (existing) {
      throw new ConflictException('Overlapping availability already exists');
    }

    return this.prisma.availability.create({
      data: {
        ...createAvailabilityDto,
        providerId,
      },
    });
  }

  async findProviderAvailability(providerId: string): Promise<Availability[]> {
    return this.prisma.availability.findMany({
      where: { providerId },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }

  async updateAvailability(
    id: string,
    updateAvailabilityDto: UpdateAvailabilityDto,
    providerId: string,
  ): Promise<Availability> {
    const availability = await this.prisma.availability.findUnique({
      where: { id },
    });

    if (!availability) {
      throw new NotFoundException('Availability not found');
    }

    if (availability.providerId !== providerId) {
      throw new BadRequestException('You cannot update this availability');
    }

    const newStart = updateAvailabilityDto.startTime ?? availability.startTime;
    const newEnd = updateAvailabilityDto.endTime ?? availability.endTime;

    if (newStart >= newEnd) {
      throw new BadRequestException('Start time must be before end time');
    }

    return this.prisma.availability.update({
      where: { id },
      data: updateAvailabilityDto,
    });
  }

  async deleteAvailability(
    id: string,
    providerId: string,
  ): Promise<{ message: string }> {
    const availability = await this.prisma.availability.findUnique({
      where: { id },
    });

    if (!availability) {
      throw new NotFoundException('Availability not found');
    }

    if (availability.providerId !== providerId) {
      throw new BadRequestException('You cannot delete this availability');
    }

    await this.prisma.availability.delete({
      where: { id },
    });

    return { message: 'Availability deleted successfully' };
  }

  // Blocked dates CRUD
  async createBlockedDate(
    createBlockedDateDto: CreateBlockedDateDto,
    providerId: string,
  ): Promise<BlockedDate> {
    const date = new Date(createBlockedDateDto.date);
    date.setHours(0, 0, 0, 0);

    const existing = await this.prisma.blockedDate.findUnique({
      where: {
        providerId_date: {
          providerId,
          date,
        },
      },
    });

    if (existing) {
      throw new ConflictException('This date is already blocked');
    }

    return this.prisma.blockedDate.create({
      data: {
        date,
        reason: createBlockedDateDto.reason,
        providerId,
      },
    });
  }

  async findProviderBlockedDates(providerId: string): Promise<BlockedDate[]> {
    return this.prisma.blockedDate.findMany({
      where: { providerId },
      orderBy: { date: 'asc' },
    });
  }

  async deleteBlockedDate(
    id: string,
    providerId: string,
  ): Promise<{ message: string }> {
    const blockedDate = await this.prisma.blockedDate.findUnique({
      where: { id },
    });

    if (!blockedDate) {
      throw new NotFoundException('Blocked date not found');
    }

    if (blockedDate.providerId !== providerId) {
      throw new BadRequestException('You cannot delete this blocked date');
    }

    await this.prisma.blockedDate.delete({
      where: { id },
    });

    return { message: 'Blocked date deleted successfully' };
  }

  // Get available slots for a service
  async getAvailableSlots(
    serviceId: string,
    query: GetAvailableSlotsDto,
  ): Promise<DayAvailability[]> {
    const service = await this.prisma.service.findUnique({
      where: { id: serviceId },
      include: { provider: true },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    const providerId = query.providerId ?? service.providerId;
    const startDate = new Date(query.startDate);
    const endDate = new Date(query.endDate);

    // Get provider's availability schedule
    const availabilities = await this.prisma.availability.findMany({
      where: { providerId },
    });

    // Get blocked dates in range
    const blockedDates = await this.prisma.blockedDate.findMany({
      where: {
        providerId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const blockedDateSet = new Set(
      blockedDates.map((bd) => bd.date.toISOString().split('T')[0]),
    );

    // Get existing bookings in range
    const existingBookings = await this.prisma.booking.findMany({
      where: {
        serviceId,
        status: {
          in: [BookingStatus.PENDING, BookingStatus.CONFIRMED],
        },
        startTime: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const result: DayAvailability[] = [];
    const current = new Date(startDate);

    while (current <= endDate) {
      const dateStr = current.toISOString().split('T')[0];
      const dayOfWeek = DAY_OF_WEEK_MAP[current.getDay()];

      // Skip blocked dates
      if (blockedDateSet.has(dateStr)) {
        current.setDate(current.getDate() + 1);
        continue;
      }

      // Get availability for this day
      const dayAvailabilities = availabilities.filter(
        (a) => a.dayOfWeek === dayOfWeek,
      );

      const slots: TimeSlot[] = [];

      for (const availability of dayAvailabilities) {
        const [startHour, startMin] = availability.startTime
          .split(':')
          .map(Number);
        const [endHour, endMin] = availability.endTime.split(':').map(Number);

        const slotStart = new Date(current);
        slotStart.setHours(startHour, startMin, 0, 0);

        const availabilityEnd = new Date(current);
        availabilityEnd.setHours(endHour, endMin, 0, 0);

        // Generate slots based on service duration
        while (
          slotStart.getTime() + service.duration * 60000 <=
          availabilityEnd.getTime()
        ) {
          const slotEnd = new Date(
            slotStart.getTime() + service.duration * 60000,
          );

          // Check if slot is available (considering capacity)
          const overlappingBookings = existingBookings.filter((booking) => {
            return (
              (booking.startTime <= slotStart && booking.endTime > slotStart) ||
              (booking.startTime < slotEnd && booking.endTime >= slotEnd) ||
              (booking.startTime >= slotStart && booking.endTime <= slotEnd)
            );
          });

          const available = overlappingBookings.length < service.capacity;

          // Skip past slots
          if (slotStart > new Date()) {
            slots.push({
              startTime: new Date(slotStart),
              endTime: new Date(slotEnd),
              available,
            });
          }

          slotStart.setMinutes(slotStart.getMinutes() + service.duration);
        }
      }

      if (slots.length > 0) {
        result.push({
          date: dateStr ?? '',
          slots,
        });
      }

      current.setDate(current.getDate() + 1);
    }

    return result;
  }
}
