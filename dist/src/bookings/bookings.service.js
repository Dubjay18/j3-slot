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
exports.BookingsService = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const prisma_service_1 = require("../prisma/prisma.service");
const notifications_service_1 = require("../notifications/notifications.service");
const client_1 = require("@prisma/client");
let BookingsService = class BookingsService {
    prisma;
    notificationsService;
    constructor(prisma, notificationsService) {
        this.prisma = prisma;
        this.notificationsService = notificationsService;
    }
    async createBooking(createBookingDto, userId) {
        const service = await this.prisma.service.findUnique({
            where: { id: createBookingDto.serviceId },
            include: { provider: true },
        });
        if (!service) {
            throw new common_1.NotFoundException('Service not found');
        }
        if (!service.isActive) {
            throw new common_1.BadRequestException('Service is not available');
        }
        const startTime = new Date(createBookingDto.startTime);
        const endTime = new Date(startTime.getTime() + service.duration * 60000);
        if (startTime < new Date()) {
            throw new common_1.BadRequestException('Cannot book in the past');
        }
        if (createBookingDto.isRecurring && createBookingDto.recurringCount) {
            const recurringGroupId = (0, uuid_1.v4)();
            const bookings = [];
            for (let i = 0; i < createBookingDto.recurringCount; i++) {
                const recurringStart = new Date(startTime);
                recurringStart.setDate(recurringStart.getDate() + i * 7);
                const recurringEnd = new Date(recurringStart.getTime() + service.duration * 60000);
                const isAvailable = await this.checkAvailability(createBookingDto.serviceId, recurringStart, recurringEnd, service.capacity);
                if (!isAvailable) {
                    throw new common_1.ConflictException(`Time slot is not available for ${recurringStart.toISOString()}`);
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
            for (const booking of bookings) {
                await this.notificationsService.sendBookingConfirmation({ booking });
            }
            return bookings;
        }
        const isAvailable = await this.checkAvailability(createBookingDto.serviceId, startTime, endTime, service.capacity);
        if (!isAvailable) {
            throw new common_1.ConflictException('Time slot is not available');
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
        await this.notificationsService.sendBookingConfirmation({ booking });
        return booking;
    }
    async findUserBookings(userId, query) {
        const where = { userId };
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
    async findProviderBookings(providerId, query) {
        const where = {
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
    async findBookingById(id, userId, userRole) {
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
            throw new common_1.NotFoundException('Booking not found');
        }
        if (userRole !== client_1.Role.ADMIN &&
            booking.userId !== userId &&
            booking.service.provider.id !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this booking');
        }
        return booking;
    }
    async updateBooking(id, updateBookingDto, userId, userRole) {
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
            throw new common_1.NotFoundException('Booking not found');
        }
        const isOwner = booking.userId === userId;
        const isProvider = booking.service.provider.id === userId;
        const isAdmin = userRole === client_1.Role.ADMIN;
        if (!isOwner && !isProvider && !isAdmin) {
            throw new common_1.ForbiddenException('You cannot update this booking');
        }
        if (updateBookingDto.status && !isProvider && !isAdmin) {
            throw new common_1.ForbiddenException('Only the provider can update booking status');
        }
        if (updateBookingDto.status) {
            this.validateStatusTransition(booking.status, updateBookingDto.status);
        }
        if (updateBookingDto.startTime) {
            const newStartTime = new Date(updateBookingDto.startTime);
            const newEndTime = new Date(newStartTime.getTime() + booking.service.duration * 60000);
            if (newStartTime < new Date()) {
                throw new common_1.BadRequestException('Cannot reschedule to a past time');
            }
            const isAvailable = await this.checkAvailability(booking.serviceId, newStartTime, newEndTime, booking.service.capacity, id);
            if (!isAvailable) {
                throw new common_1.ConflictException('New time slot is not available');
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
                    ? new Date(new Date(updateBookingDto.startTime).getTime() +
                        booking.service.duration * 60000)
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
    async cancelBooking(id, userId, userRole) {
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
            throw new common_1.NotFoundException('Booking not found');
        }
        const isOwner = booking.userId === userId;
        const isProvider = booking.service.provider.id === userId;
        const isAdmin = userRole === client_1.Role.ADMIN;
        if (!isOwner && !isProvider && !isAdmin) {
            throw new common_1.ForbiddenException('You cannot cancel this booking');
        }
        if (booking.status === client_1.BookingStatus.CANCELLED) {
            throw new common_1.BadRequestException('Booking is already cancelled');
        }
        if (booking.status === client_1.BookingStatus.COMPLETED) {
            throw new common_1.BadRequestException('Cannot cancel a completed booking');
        }
        const cancelledBooking = await this.prisma.booking.update({
            where: { id },
            data: { status: client_1.BookingStatus.CANCELLED },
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
        const cancelledByProvider = isProvider || isAdmin;
        await this.notificationsService.sendBookingCancellation({ booking: cancelledBooking }, cancelledByProvider);
        return cancelledBooking;
    }
    async checkAvailability(serviceId, startTime, endTime, capacity, excludeBookingId) {
        const where = {
            serviceId,
            status: {
                in: [client_1.BookingStatus.PENDING, client_1.BookingStatus.CONFIRMED],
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
    validateStatusTransition(currentStatus, newStatus) {
        const validTransitions = {
            [client_1.BookingStatus.PENDING]: [
                client_1.BookingStatus.CONFIRMED,
                client_1.BookingStatus.CANCELLED,
            ],
            [client_1.BookingStatus.CONFIRMED]: [
                client_1.BookingStatus.COMPLETED,
                client_1.BookingStatus.CANCELLED,
            ],
            [client_1.BookingStatus.CANCELLED]: [],
            [client_1.BookingStatus.COMPLETED]: [],
        };
        if (!validTransitions[currentStatus].includes(newStatus)) {
            throw new common_1.BadRequestException(`Cannot transition from ${currentStatus} to ${newStatus}`);
        }
    }
    applyQueryFilters(where, query) {
        if (query.serviceId) {
            where.serviceId = query.serviceId;
        }
        if (query.status) {
            where.status = query.status;
        }
        if (query.startDate) {
            where.startTime = {
                ...(where.startTime || {}),
                gte: new Date(query.startDate),
            };
        }
        if (query.endDate) {
            where.startTime = {
                ...(where.startTime || {}),
                lte: new Date(query.endDate),
            };
        }
    }
};
exports.BookingsService = BookingsService;
exports.BookingsService = BookingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        notifications_service_1.NotificationsService])
], BookingsService);
//# sourceMappingURL=bookings.service.js.map