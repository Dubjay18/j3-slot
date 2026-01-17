import { AvailabilityService } from './availability.service';
import { CreateAvailabilityDto, UpdateAvailabilityDto, CreateBlockedDateDto, GetAvailableSlotsDto, DayAvailability } from './dto/availability.dto';
import type { User, Availability, BlockedDate } from '@prisma/client';
export declare class AvailabilityController {
    private readonly availabilityService;
    constructor(availabilityService: AvailabilityService);
    getAvailableSlots(serviceId: string, query: GetAvailableSlotsDto): Promise<DayAvailability[]>;
    createAvailability(createAvailabilityDto: CreateAvailabilityDto, user: User): Promise<Availability>;
    getProviderAvailability(providerId: string): Promise<Availability[]>;
    updateAvailability(id: string, updateAvailabilityDto: UpdateAvailabilityDto, user: User): Promise<Availability>;
    deleteAvailability(id: string, user: User): Promise<{
        message: string;
    }>;
}
export declare class BlockedDatesController {
    private readonly availabilityService;
    constructor(availabilityService: AvailabilityService);
    createBlockedDate(createBlockedDateDto: CreateBlockedDateDto, user: User): Promise<BlockedDate>;
    getProviderBlockedDates(providerId: string): Promise<BlockedDate[]>;
    deleteBlockedDate(id: string, user: User): Promise<{
        message: string;
    }>;
}
