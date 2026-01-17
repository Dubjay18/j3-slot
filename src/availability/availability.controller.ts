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
import { AvailabilityService } from './availability.service';
import {
  CreateAvailabilityDto,
  UpdateAvailabilityDto,
  CreateBlockedDateDto,
  GetAvailableSlotsDto,
  DayAvailability,
} from './dto/availability.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Public } from '../common/decorators/public.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { User, Availability, BlockedDate } from '@prisma/client';
import { Role } from '@prisma/client';

@Controller('availability')
@ApiTags('Availability')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  // Get available slots for a service (public)
  @Public()
  @Get(':serviceId')
  @ApiOperation({ summary: 'Get available time slots for a service' })
  async getAvailableSlots(
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
    @Query() query: GetAvailableSlotsDto,
  ): Promise<DayAvailability[]> {
    return this.availabilityService.getAvailableSlots(serviceId, query);
  }

  // Provider availability management
  @Post()
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Create availability slot' })
  async createAvailability(
    @Body() createAvailabilityDto: CreateAvailabilityDto,
    @CurrentUser() user: User,
  ): Promise<Availability> {
    return this.availabilityService.createAvailability(
      createAvailabilityDto,
      user.id,
    );
  }

  @Get('provider/:providerId')
  @ApiOperation({ summary: "Get provider's availability schedule" })
  async getProviderAvailability(
    @Param('providerId', ParseUUIDPipe) providerId: string,
  ): Promise<Availability[]> {
    return this.availabilityService.findProviderAvailability(providerId);
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Update availability' })
  async updateAvailability(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateAvailabilityDto: UpdateAvailabilityDto,
    @CurrentUser() user: User,
  ): Promise<Availability> {
    return this.availabilityService.updateAvailability(
      id,
      updateAvailabilityDto,
      user.id,
    );
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Delete availability' })
  async deleteAvailability(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    return this.availabilityService.deleteAvailability(id, user.id);
  }
}

@Controller('blocked-dates')
@ApiTags('Blocked Dates')
export class BlockedDatesController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Create blocked date' })
  async createBlockedDate(
    @Body() createBlockedDateDto: CreateBlockedDateDto,
    @CurrentUser() user: User,
  ): Promise<BlockedDate> {
    return this.availabilityService.createBlockedDate(
      createBlockedDateDto,
      user.id,
    );
  }

  @Get('provider/:providerId')
  @ApiOperation({ summary: "Get provider's blocked dates" })
  async getProviderBlockedDates(
    @Param('providerId', ParseUUIDPipe) providerId: string,
  ): Promise<BlockedDate[]> {
    return this.availabilityService.findProviderBlockedDates(providerId);
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: 'Delete blocked date' })
  async deleteBlockedDate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<{ message: string }> {
    return this.availabilityService.deleteBlockedDate(id, user.id);
  }
}
