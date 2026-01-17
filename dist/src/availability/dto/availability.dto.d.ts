import { DayOfWeek } from '@prisma/client';
export declare class CreateAvailabilityDto {
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
    isRecurring?: boolean;
}
export declare class UpdateAvailabilityDto {
    startTime?: string;
    endTime?: string;
    isRecurring?: boolean;
}
export declare class CreateBlockedDateDto {
    date: string;
    reason?: string;
}
export declare class GetAvailableSlotsDto {
    startDate: string;
    endDate: string;
    providerId?: string;
}
export interface TimeSlot {
    startTime: Date;
    endTime: Date;
    available: boolean;
}
export interface DayAvailability {
    date: string;
    slots: TimeSlot[];
}
