import { PrismaService } from '../prisma/prisma.service';
import { CreateAvailabilityDto, UpdateAvailabilityDto, CreateBlockedDateDto, GetAvailableSlotsDto, DayAvailability } from './dto/availability.dto';
import { Availability, BlockedDate } from '@prisma/client';
export declare class AvailabilityService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    createAvailability(createAvailabilityDto: CreateAvailabilityDto, providerId: string): Promise<Availability>;
    findProviderAvailability(providerId: string): Promise<Availability[]>;
    updateAvailability(id: string, updateAvailabilityDto: UpdateAvailabilityDto, providerId: string): Promise<Availability>;
    deleteAvailability(id: string, providerId: string): Promise<{
        message: string;
    }>;
    createBlockedDate(createBlockedDateDto: CreateBlockedDateDto, providerId: string): Promise<BlockedDate>;
    findProviderBlockedDates(providerId: string): Promise<BlockedDate[]>;
    deleteBlockedDate(id: string, providerId: string): Promise<{
        message: string;
    }>;
    getAvailableSlots(serviceId: string, query: GetAvailableSlotsDto): Promise<DayAvailability[]>;
}
