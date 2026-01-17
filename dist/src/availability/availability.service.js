"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AvailabilityService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const client_1 = require("@prisma/client");
const DAY_OF_WEEK_MAP = {
    0: client_1.DayOfWeek.SUNDAY,
    1: client_1.DayOfWeek.MONDAY,
    2: client_1.DayOfWeek.TUESDAY,
    3: client_1.DayOfWeek.WEDNESDAY,
    4: client_1.DayOfWeek.THURSDAY,
    5: client_1.DayOfWeek.FRIDAY,
    6: client_1.DayOfWeek.SATURDAY,
};
let AvailabilityService = class AvailabilityService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createAvailability(createAvailabilityDto, providerId) {
        if (createAvailabilityDto.startTime >= createAvailabilityDto.endTime) {
            throw new common_1.BadRequestException('Start time must be before end time');
        }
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
            throw new common_1.ConflictException('Overlapping availability already exists');
        }
        return this.prisma.availability.create({
            data: {
                ...createAvailabilityDto,
                providerId,
            },
        });
    }
    async findProviderAvailability(providerId) {
        return this.prisma.availability.findMany({
            where: { providerId },
            orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
        });
    }
    async updateAvailability(id, updateAvailabilityDto, providerId) {
        const availability = await this.prisma.availability.findUnique({
            where: { id },
        });
        if (!availability) {
            throw new common_1.NotFoundException('Availability not found');
        }
        if (availability.providerId !== providerId) {
            throw new common_1.BadRequestException('You cannot update this availability');
        }
        const newStart = updateAvailabilityDto.startTime ?? availability.startTime;
        const newEnd = updateAvailabilityDto.endTime ?? availability.endTime;
        if (newStart >= newEnd) {
            throw new common_1.BadRequestException('Start time must be before end time');
        }
        return this.prisma.availability.update({
            where: { id },
            data: updateAvailabilityDto,
        });
    }
    async deleteAvailability(id, providerId) {
        const availability = await this.prisma.availability.findUnique({
            where: { id },
        });
        if (!availability) {
            throw new common_1.NotFoundException('Availability not found');
        }
        if (availability.providerId !== providerId) {
            throw new common_1.BadRequestException('You cannot delete this availability');
        }
        await this.prisma.availability.delete({
            where: { id },
        });
        return { message: 'Availability deleted successfully' };
    }
    async createBlockedDate(createBlockedDateDto, providerId) {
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
            throw new common_1.ConflictException('This date is already blocked');
        }
        return this.prisma.blockedDate.create({
            data: {
                date,
                reason: createBlockedDateDto.reason,
                providerId,
            },
        });
    }
    async findProviderBlockedDates(providerId) {
        return this.prisma.blockedDate.findMany({
            where: { providerId },
            orderBy: { date: 'asc' },
        });
    }
    async deleteBlockedDate(id, providerId) {
        const blockedDate = await this.prisma.blockedDate.findUnique({
            where: { id },
        });
        if (!blockedDate) {
            throw new common_1.NotFoundException('Blocked date not found');
        }
        if (blockedDate.providerId !== providerId) {
            throw new common_1.BadRequestException('You cannot delete this blocked date');
        }
        await this.prisma.blockedDate.delete({
            where: { id },
        });
        return { message: 'Blocked date deleted successfully' };
    }
    async getAvailableSlots(serviceId, query) {
        const service = await this.prisma.service.findUnique({
            where: { id: serviceId },
            include: { provider: true },
        });
        if (!service) {
            throw new common_1.NotFoundException('Service not found');
        }
        const providerId = query.providerId ?? service.providerId;
        const startDate = new Date(query.startDate);
        const endDate = new Date(query.endDate);
        const availabilities = await this.prisma.availability.findMany({
            where: { providerId },
        });
        const blockedDates = await this.prisma.blockedDate.findMany({
            where: {
                providerId,
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
        });
        const blockedDateSet = new Set(blockedDates.map((bd) => bd.date.toISOString().split('T')[0]));
        const existingBookings = await this.prisma.booking.findMany({
            where: {
                serviceId,
                status: {
                    in: [client_1.BookingStatus.PENDING, client_1.BookingStatus.CONFIRMED],
                },
                startTime: {
                    gte: startDate,
                    lte: endDate,
                },
            },
        });
        const result = [];
        const current = new Date(startDate);
        while (current <= endDate) {
            const dateStr = current.toISOString().split('T')[0];
            const dayOfWeek = DAY_OF_WEEK_MAP[current.getDay()];
            if (blockedDateSet.has(dateStr)) {
                current.setDate(current.getDate() + 1);
                continue;
            }
            const dayAvailabilities = availabilities.filter((a) => a.dayOfWeek === dayOfWeek);
            const slots = [];
            for (const availability of dayAvailabilities) {
                const [startHour, startMin] = availability.startTime
                    .split(':')
                    .map(Number);
                const [endHour, endMin] = availability.endTime.split(':').map(Number);
                const slotStart = new Date(current);
                slotStart.setHours(startHour, startMin, 0, 0);
                const availabilityEnd = new Date(current);
                availabilityEnd.setHours(endHour, endMin, 0, 0);
                while (slotStart.getTime() + service.duration * 60000 <=
                    availabilityEnd.getTime()) {
                    const slotEnd = new Date(slotStart.getTime() + service.duration * 60000);
                    const overlappingBookings = existingBookings.filter((booking) => {
                        return ((booking.startTime <= slotStart && booking.endTime > slotStart) ||
                            (booking.startTime < slotEnd && booking.endTime >= slotEnd) ||
                            (booking.startTime >= slotStart && booking.endTime <= slotEnd));
                    });
                    const available = overlappingBookings.length < service.capacity;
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
};
exports.AvailabilityService = AvailabilityService;
exports.AvailabilityService = AvailabilityService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AvailabilityService);
//# sourceMappingURL=availability.service.js.map