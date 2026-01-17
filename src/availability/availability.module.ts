import { Module } from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import {
  AvailabilityController,
  BlockedDatesController,
} from './availability.controller';

@Module({
  controllers: [AvailabilityController, BlockedDatesController],
  providers: [AvailabilityService],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
