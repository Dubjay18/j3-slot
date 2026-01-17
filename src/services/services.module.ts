import { Module } from '@nestjs/common';
import { ServicesService } from './services.service';
import { ServicesController, CategoriesController } from './services.controller';

@Module({
  controllers: [ServicesController, CategoriesController],
  providers: [ServicesService],
  exports: [ServicesService],
})
export class ServicesModule {}
