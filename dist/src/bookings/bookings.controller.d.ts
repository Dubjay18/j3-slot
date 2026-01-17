import { BookingsService, BookingWithRelations } from './bookings.service';
import { CreateBookingDto, UpdateBookingDto, BookingQueryDto } from './dto/booking.dto';
import type { User } from '@prisma/client';
export declare class BookingsController {
    private readonly bookingsService;
    constructor(bookingsService: BookingsService);
    createBooking(createBookingDto: CreateBookingDto, user: User): Promise<BookingWithRelations | BookingWithRelations[]>;
    findUserBookings(query: BookingQueryDto, user: User): Promise<{
        bookings: BookingWithRelations[];
        total: number;
    }>;
    findProviderBookings(query: BookingQueryDto, user: User): Promise<{
        bookings: BookingWithRelations[];
        total: number;
    }>;
    findBookingById(id: string, user: User): Promise<BookingWithRelations>;
    updateBooking(id: string, updateBookingDto: UpdateBookingDto, user: User): Promise<BookingWithRelations>;
    cancelBooking(id: string, user: User): Promise<BookingWithRelations>;
}
