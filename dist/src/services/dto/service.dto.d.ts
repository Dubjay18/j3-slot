export declare class CreateServiceDto {
    name: string;
    description?: string;
    duration: number;
    price: number;
    capacity?: number;
    categoryId: string;
}
export declare class UpdateServiceDto {
    name?: string;
    description?: string;
    duration?: number;
    price?: number;
    capacity?: number;
    categoryId?: string;
    isActive?: boolean;
}
export declare class CreateCategoryDto {
    name: string;
    description?: string;
}
export declare class UpdateCategoryDto {
    name?: string;
    description?: string;
}
export declare class ServiceQueryDto {
    skip?: number;
    take?: number;
    categoryId?: string;
    providerId?: string;
    isActive?: boolean;
    search?: string;
}
