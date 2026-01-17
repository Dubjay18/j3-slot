import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { ServicesService } from './services.service';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';

describe('ServicesService', () => {
  let service: ServicesService;
  let prismaService: jest.Mocked<PrismaService>;

  const mockCategory = {
    id: 'category-id-1',
    name: 'Test Category',
    description: 'A test category',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockProvider = {
    id: 'provider-id-1',
    firstName: 'John',
    lastName: 'Provider',
    email: 'provider@example.com',
  };

  const mockService = {
    id: 'service-id-1',
    name: 'Test Service',
    description: 'A test service',
    duration: 60,
    price: 100,
    capacity: 1,
    isActive: true,
    categoryId: 'category-id-1',
    providerId: 'provider-id-1',
    createdAt: new Date(),
    updatedAt: new Date(),
    category: mockCategory,
    provider: mockProvider,
  };

  beforeEach(async () => {
    const mockPrismaService = {
      service: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      category: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServicesService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<ServicesService>(ServicesService);
    prismaService = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createService', () => {
    const createServiceDto = {
      name: 'New Service',
      description: 'A new service',
      duration: 60,
      price: 100,
      categoryId: 'category-id-1',
    };

    it('should create a service successfully', async () => {
      (prismaService.category.findUnique as jest.Mock).mockResolvedValue(
        mockCategory,
      );
      (prismaService.service.create as jest.Mock).mockResolvedValue(
        mockService,
      );

      const result = await service.createService(
        createServiceDto,
        'provider-id-1',
      );

      expect(result).toEqual(mockService);
    });

    it('should throw NotFoundException if category not found', async () => {
      (prismaService.category.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.createService(createServiceDto, 'provider-id-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAllServices', () => {
    it('should return paginated services', async () => {
      (prismaService.service.findMany as jest.Mock).mockResolvedValue([
        mockService,
      ]);
      (prismaService.service.count as jest.Mock).mockResolvedValue(1);

      const result = await service.findAllServices({});

      expect(result.services).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should filter by category', async () => {
      (prismaService.service.findMany as jest.Mock).mockResolvedValue([
        mockService,
      ]);
      (prismaService.service.count as jest.Mock).mockResolvedValue(1);

      await service.findAllServices({ categoryId: 'category-id-1' });

      expect(prismaService.service.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ categoryId: 'category-id-1' }),
        }),
      );
    });
  });

  describe('findServiceById', () => {
    it('should return a service', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );

      const result = await service.findServiceById('service-id-1');

      expect(result).toEqual(mockService);
    });

    it('should throw NotFoundException if service not found', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(service.findServiceById('invalid-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateService', () => {
    const updateDto = { name: 'Updated Service' };

    it('should update service as owner', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );
      (prismaService.service.update as jest.Mock).mockResolvedValue({
        ...mockService,
        ...updateDto,
      });

      const result = await service.updateService(
        'service-id-1',
        updateDto,
        'provider-id-1',
        Role.PROVIDER,
      );

      expect(result.name).toBe('Updated Service');
    });

    it('should update service as admin', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );
      (prismaService.service.update as jest.Mock).mockResolvedValue({
        ...mockService,
        ...updateDto,
      });

      const result = await service.updateService(
        'service-id-1',
        updateDto,
        'admin-id',
        Role.ADMIN,
      );

      expect(result.name).toBe('Updated Service');
    });

    it('should throw ForbiddenException for non-owner', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );

      await expect(
        service.updateService(
          'service-id-1',
          updateDto,
          'other-user',
          Role.PROVIDER,
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('deleteService', () => {
    it('should delete service as owner', async () => {
      (prismaService.service.findUnique as jest.Mock).mockResolvedValue(
        mockService,
      );
      (prismaService.service.delete as jest.Mock).mockResolvedValue(
        mockService,
      );

      const result = await service.deleteService(
        'service-id-1',
        'provider-id-1',
        Role.PROVIDER,
      );

      expect(result.message).toContain('deleted');
    });
  });

  // Category tests
  describe('createCategory', () => {
    it('should create a category', async () => {
      (prismaService.category.findUnique as jest.Mock).mockResolvedValue(null);
      (prismaService.category.create as jest.Mock).mockResolvedValue(
        mockCategory,
      );

      const result = await service.createCategory({ name: 'New Category' });

      expect(result).toEqual(mockCategory);
    });

    it('should throw ConflictException if category exists', async () => {
      (prismaService.category.findUnique as jest.Mock).mockResolvedValue(
        mockCategory,
      );

      await expect(
        service.createCategory({ name: 'Test Category' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findAllCategories', () => {
    it('should return all categories', async () => {
      (prismaService.category.findMany as jest.Mock).mockResolvedValue([
        mockCategory,
      ]);

      const result = await service.findAllCategories();

      expect(result).toHaveLength(1);
    });
  });

  describe('deleteCategory', () => {
    it('should delete category without services', async () => {
      (prismaService.category.findUnique as jest.Mock).mockResolvedValue({
        ...mockCategory,
        services: [],
      });
      (prismaService.category.delete as jest.Mock).mockResolvedValue(
        mockCategory,
      );

      const result = await service.deleteCategory('category-id-1');

      expect(result.message).toContain('deleted');
    });

    it('should throw ConflictException if category has services', async () => {
      (prismaService.category.findUnique as jest.Mock).mockResolvedValue({
        ...mockCategory,
        services: [mockService],
      });

      await expect(service.deleteCategory('category-id-1')).rejects.toThrow(
        ConflictException,
      );
    });
  });
});
