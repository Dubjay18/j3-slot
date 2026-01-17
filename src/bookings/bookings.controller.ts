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
import { BookingsService, BookingWithRelations } from './bookings.service';
import {
  CreateBookingDto,
  UpdateBookingDto,
  BookingQueryDto,
} from './dto/booking.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { User } from '@prisma/client';
import { Role } from '@prisma/client';

@Controller('bookings')
@ApiTags('Bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new booking' })
  async createBooking(
    @Body() createBookingDto: CreateBookingDto,
    @CurrentUser() user: User,
  ): Promise<BookingWithRelations | BookingWithRelations[]> {
    return this.bookingsService.createBooking(createBookingDto, user.id);
  }

  @Get()
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: "List current user's bookings" })
  async findUserBookings(
    @Query() query: BookingQueryDto,
    @CurrentUser() user: User,
  ): Promise<{ bookings: BookingWithRelations[]; total: number }> {
    return this.bookingsService.findUserBookings(user.id, query);
  }

  @Get('provider')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles(Role.PROVIDER, Role.ADMIN)
  @ApiOperation({ summary: "List provider's bookings" })
  async findProviderBookings(
    @Query() query: BookingQueryDto,
    @CurrentUser() user: User,
  ): Promise<{ bookings: BookingWithRelations[]; total: number }> {
    return this.bookingsService.findProviderBookings(user.id, query);
  }

  @Get(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get booking details' })
  async findBookingById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<BookingWithRelations> {
    return this.bookingsService.findBookingById(id, user.id, user.role);
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update booking' })
  async updateBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateBookingDto: UpdateBookingDto,
    @CurrentUser() user: User,
  ): Promise<BookingWithRelations> {
    return this.bookingsService.updateBooking(
      id,
      updateBookingDto,
      user.id,
      user.role,
    );
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Cancel booking' })
  async cancelBooking(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: User,
  ): Promise<BookingWithRelations> {
    return this.bookingsService.cancelBooking(id, user.id, user.role);
  }
}
