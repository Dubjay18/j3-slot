import { ServicesService, ServiceWithRelations } from './services.service';
import { CreateServiceDto, UpdateServiceDto, CreateCategoryDto, UpdateCategoryDto, ServiceQueryDto } from './dto/service.dto';
import type { User, Category } from '@prisma/client';
export declare class ServicesController {
    private readonly servicesService;
    constructor(servicesService: ServicesService);
    createService(createServiceDto: CreateServiceDto, user: User): Promise<ServiceWithRelations>;
    findAllServices(query: ServiceQueryDto): Promise<{
        services: ServiceWithRelations[];
        total: number;
    }>;
    findServiceById(id: string): Promise<ServiceWithRelations>;
    updateService(id: string, updateServiceDto: UpdateServiceDto, user: User): Promise<ServiceWithRelations>;
    deleteService(id: string, user: User): Promise<{
        message: string;
    }>;
}
export declare class CategoriesController {
    private readonly servicesService;
    constructor(servicesService: ServicesService);
    createCategory(createCategoryDto: CreateCategoryDto): Promise<Category>;
    findAllCategories(): Promise<Category[]>;
    findCategoryById(id: string): Promise<Category>;
    updateCategory(id: string, updateCategoryDto: UpdateCategoryDto): Promise<Category>;
    deleteCategory(id: string): Promise<{
        message: string;
    }>;
}
