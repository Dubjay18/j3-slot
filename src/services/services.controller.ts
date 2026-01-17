import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ServicesService, ServiceWithRelations } from './services.service';
import {
  CreateServiceDto,
  UpdateServiceDto,
  CreateCategoryDto,
  UpdateCategoryDto,
  ServiceQueryDto,
} from './dto/service.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { User, Category } from '@prisma/client';
import { Role } from '@prisma/client';

@Controller('services')
@ApiTags('Services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Create a new service' })
  async createService(
    @Body() createServiceDto: CreateServiceDto,
    @CurrentUser() user: User,
  ): Promise<ServiceWithRelations> {
    return this.servicesService.createService(createServiceDto, user.id);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all services with filters' })
  async findAllServices(
    @Query() query: ServiceQueryDto,
  ): Promise<{ services: ServiceWithRelations[]; total: number }> {
    return this.servicesService.findAllServices(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get service details by ID' })
  async findServiceById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ServiceWithRelations> {
    return this.servicesService.findServiceById(id);
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Update service' })
  async updateService(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateServiceDto: UpdateServiceDto,
    @CurrentUser() user: User,
  ): Promise<ServiceWithRelations> {
    return this.servicesService.updateService(
      id,
      updateServiceDto,
      user.id,
      user.role,
    );
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Delete service' })
  async deleteService(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    return this.servicesService.deleteService(id, user.id, user.role);
  }
}

@Controller('categories')
@ApiTags('Categories')
export class CategoriesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Create a new category' })
  async createCategory(
    @Body() createCategoryDto: CreateCategoryDto,
  ): Promise<Category> {
    return this.servicesService.createCategory(createCategoryDto);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all categories' })
  async findAllCategories(): Promise<Category[]> {
    return this.servicesService.findAllCategories();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get category by ID' })
  async findCategoryById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<Category> {
    return this.servicesService.findCategoryById(id);
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Update category' })
  async updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ): Promise<Category> {
    return this.servicesService.updateCategory(id, updateCategoryDto);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Delete category' })
  async deleteCategory(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ message: string }> {
    return this.servicesService.deleteCategory(id);
  }
}
