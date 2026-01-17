import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateServiceDto,
  UpdateServiceDto,
  CreateCategoryDto,
  UpdateCategoryDto,
  ServiceQueryDto,
} from './dto/service.dto';
import { Service, Category, Role, Prisma } from '@prisma/client';

export type ServiceWithRelations = Service & {
  category: Category;
  provider: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
};

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  // Service methods
  async createService(
    createServiceDto: CreateServiceDto,
    providerId: string,
  ): Promise<ServiceWithRelations> {
    // Verify category exists
    const category = await this.prisma.category.findUnique({
      where: { id: createServiceDto.categoryId },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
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

  async findAllServices(
    query: ServiceQueryDto,
  ): Promise<{ services: ServiceWithRelations[]; total: number }> {
    const where: Prisma.ServiceWhereInput = {};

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

  async findServiceById(id: string): Promise<ServiceWithRelations> {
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
      throw new NotFoundException('Service not found');
    }

    return service;
  }

  async updateService(
    id: string,
    updateServiceDto: UpdateServiceDto,
    userId: string,
    userRole: Role,
  ): Promise<ServiceWithRelations> {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    // Only the provider or admin can update the service
    if (service.providerId !== userId && userRole !== Role.ADMIN) {
      throw new ForbiddenException(
        'You are not allowed to update this service',
      );
    }

    if (updateServiceDto.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: updateServiceDto.categoryId },
      });

      if (!category) {
        throw new NotFoundException('Category not found');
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

  async deleteService(
    id: string,
    userId: string,
    userRole: Role,
  ): Promise<{ message: string }> {
    const service = await this.prisma.service.findUnique({
      where: { id },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    if (service.providerId !== userId && userRole !== Role.ADMIN) {
      throw new ForbiddenException(
        'You are not allowed to delete this service',
      );
    }

    await this.prisma.service.delete({
      where: { id },
    });

    return { message: 'Service deleted successfully' };
  }

  // Category methods
  async createCategory(
    createCategoryDto: CreateCategoryDto,
  ): Promise<Category> {
    const existing = await this.prisma.category.findUnique({
      where: { name: createCategoryDto.name },
    });

    if (existing) {
      throw new ConflictException('Category with this name already exists');
    }

    return this.prisma.category.create({
      data: createCategoryDto,
    });
  }

  async findAllCategories(): Promise<Category[]> {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async findCategoryById(id: string): Promise<Category> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    return category;
  }

  async updateCategory(
    id: string,
    updateCategoryDto: UpdateCategoryDto,
  ): Promise<Category> {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (updateCategoryDto.name && updateCategoryDto.name !== category.name) {
      const existing = await this.prisma.category.findUnique({
        where: { name: updateCategoryDto.name },
      });

      if (existing) {
        throw new ConflictException('Category with this name already exists');
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: updateCategoryDto,
    });
  }

  async deleteCategory(id: string): Promise<{ message: string }> {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { services: { take: 1 } },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    if (category.services.length > 0) {
      throw new ConflictException(
        'Cannot delete category with existing services',
      );
    }

    await this.prisma.category.delete({
      where: { id },
    });

    return { message: 'Category deleted successfully' };
  }
}
