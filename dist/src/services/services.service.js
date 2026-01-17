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
exports.ServicesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const client_1 = require("@prisma/client");
let ServicesService = class ServicesService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createService(createServiceDto, providerId) {
        const category = await this.prisma.category.findUnique({
            where: { id: createServiceDto.categoryId },
        });
        if (!category) {
            throw new common_1.NotFoundException('Category not found');
        }
        const service = await this.prisma.service.create({
            data: {
                ...createServiceDto,
                price: createServiceDto.price,
                providerId,
            },
            include: {
                category: true,
                provider: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
            },
        });
        return service;
    }
    async findAllServices(query) {
        const where = {};
        if (query.categoryId) {
            where.categoryId = query.categoryId;
        }
        if (query.providerId) {
            where.providerId = query.providerId;
        }
        if (query.isActive !== undefined) {
            where.isActive = query.isActive;
        }
        if (query.search) {
            where.OR = [
                { name: { contains: query.search, mode: 'insensitive' } },
                { description: { contains: query.search, mode: 'insensitive' } },
            ];
        }
        const [services, total] = await Promise.all([
            this.prisma.service.findMany({
                where,
                skip: query.skip ?? 0,
                take: query.take ?? 10,
                include: {
                    category: true,
                    provider: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },
                },
                orderBy: { createdAt: 'desc' },
            }),
            this.prisma.service.count({ where }),
        ]);
        return { services, total };
    }
    async findServiceById(id) {
        const service = await this.prisma.service.findUnique({
            where: { id },
            include: {
                category: true,
                provider: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
            },
        });
        if (!service) {
            throw new common_1.NotFoundException('Service not found');
        }
        return service;
    }
    async updateService(id, updateServiceDto, userId, userRole) {
        const service = await this.prisma.service.findUnique({
            where: { id },
        });
        if (!service) {
            throw new common_1.NotFoundException('Service not found');
        }
        if (service.providerId !== userId && userRole !== client_1.Role.ADMIN) {
            throw new common_1.ForbiddenException('You are not allowed to update this service');
        }
        if (updateServiceDto.categoryId) {
            const category = await this.prisma.category.findUnique({
                where: { id: updateServiceDto.categoryId },
            });
            if (!category) {
                throw new common_1.NotFoundException('Category not found');
            }
        }
        const updatedService = await this.prisma.service.update({
            where: { id },
            data: updateServiceDto,
            include: {
                category: true,
                provider: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                    },
                },
            },
        });
        return updatedService;
    }
    async deleteService(id, userId, userRole) {
        const service = await this.prisma.service.findUnique({
            where: { id },
        });
        if (!service) {
            throw new common_1.NotFoundException('Service not found');
        }
        if (service.providerId !== userId && userRole !== client_1.Role.ADMIN) {
            throw new common_1.ForbiddenException('You are not allowed to delete this service');
        }
        await this.prisma.service.delete({
            where: { id },
        });
        return { message: 'Service deleted successfully' };
    }
    async createCategory(createCategoryDto) {
        const existing = await this.prisma.category.findUnique({
            where: { name: createCategoryDto.name },
        });
        if (existing) {
            throw new common_1.ConflictException('Category with this name already exists');
        }
        return this.prisma.category.create({
            data: createCategoryDto,
        });
    }
    async findAllCategories() {
        return this.prisma.category.findMany({
            orderBy: { name: 'asc' },
        });
    }
    async findCategoryById(id) {
        const category = await this.prisma.category.findUnique({
            where: { id },
        });
        if (!category) {
            throw new common_1.NotFoundException('Category not found');
        }
        return category;
    }
    async updateCategory(id, updateCategoryDto) {
        const category = await this.prisma.category.findUnique({
            where: { id },
        });
        if (!category) {
            throw new common_1.NotFoundException('Category not found');
        }
        if (updateCategoryDto.name && updateCategoryDto.name !== category.name) {
            const existing = await this.prisma.category.findUnique({
                where: { name: updateCategoryDto.name },
            });
            if (existing) {
                throw new common_1.ConflictException('Category with this name already exists');
            }
        }
        return this.prisma.category.update({
            where: { id },
            data: updateCategoryDto,
        });
    }
    async deleteCategory(id) {
        const category = await this.prisma.category.findUnique({
            where: { id },
            include: { services: { take: 1 } },
        });
        if (!category) {
            throw new common_1.NotFoundException('Category not found');
        }
        if (category.services.length > 0) {
            throw new common_1.ConflictException('Cannot delete category with existing services');
        }
        await this.prisma.category.delete({
            where: { id },
        });
        return { message: 'Category deleted successfully' };
    }
};
exports.ServicesService = ServicesService;
exports.ServicesService = ServicesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ServicesService);
//# sourceMappingURL=services.service.js.map