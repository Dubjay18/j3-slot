import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateBookingDto, UpdateBookingDto, BookingQueryDto } from './dto/booking.dto';
import { Booking, Role, Service } from '@prisma/client';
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
export declare class BookingsService {
    private readonly prisma;
    private readonly notificationsService;
    constructor(prisma: PrismaService, notificationsService: NotificationsService);
    createBooking(createBookingDto: CreateBookingDto, userId: string): Promise<BookingWithRelations | BookingWithRelations[]>;
    findUserBookings(userId: string, query: BookingQueryDto): Promise<{
        bookings: BookingWithRelations[];
        total: number;
    }>;
    findProviderBookings(providerId: string, query: BookingQueryDto): Promise<{
        bookings: BookingWithRelations[];
        total: number;
    }>;
    findBookingById(id: string, userId: string, userRole: Role): Promise<BookingWithRelations>;
    updateBooking(id: string, updateBookingDto: UpdateBookingDto, userId: string, userRole: Role): Promise<BookingWithRelations>;
    cancelBooking(id: string, userId: string, userRole: Role): Promise<BookingWithRelations>;
    private checkAvailability;
    private validateStatusTransition;
    private applyQueryFilters;
}
