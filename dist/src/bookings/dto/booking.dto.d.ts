import { BookingStatus } from '@prisma/client';
export declare class CreateBookingDto {
    serviceId: string;
    startTime: string;
    notes?: string;
    isRecurring?: boolean;
    recurringCount?: number;
}
export declare class UpdateBookingDto {
    startTime?: string;
    notes?: string;
    status?: BookingStatus;
}
export declare class BookingQueryDto {
    skip?: number;
    take?: number;
    serviceId?: string;
    status?: BookingStatus;
    startDate?: string;
    endDate?: string;
}
export declare class ConfirmBookingDto {
    status: BookingStatus;
}
