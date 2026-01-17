import { PrismaService } from '../prisma/prisma.service';
import { CreateServiceDto, UpdateServiceDto, CreateCategoryDto, UpdateCategoryDto, ServiceQueryDto } from './dto/service.dto';
import { Service, Category, Role } from '@prisma/client';
export type ServiceWithRelations = Service & {
    category: Category;
    provider: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
    };
};
export declare class ServicesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    createService(createServiceDto: CreateServiceDto, providerId: string): Promise<ServiceWithRelations>;
    findAllServices(query: ServiceQueryDto): Promise<{
        services: ServiceWithRelations[];
        total: number;
    }>;
    findServiceById(id: string): Promise<ServiceWithRelations>;
    updateService(id: string, updateServiceDto: UpdateServiceDto, userId: string, userRole: Role): Promise<ServiceWithRelations>;
    deleteService(id: string, userId: string, userRole: Role): Promise<{
        message: string;
    }>;
    createCategory(createCategoryDto: CreateCategoryDto): Promise<Category>;
    findAllCategories(): Promise<Category[]>;
    findCategoryById(id: string): Promise<Category>;
    updateCategory(id: string, updateCategoryDto: UpdateCategoryDto): Promise<Category>;
    deleteCategory(id: string): Promise<{
        message: string;
    }>;
}
