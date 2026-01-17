import {
  IsString,
  IsOptional,
  IsNumber,
  IsPositive,
  IsUUID,
  Min,
  MinLength,
  MaxLength,
  IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateServiceDto {
  @ApiProperty({
    description: 'Service name',
    example: 'Hair Cutting',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  @ApiProperty({
    description: 'Service description',
    example: 'Professional hair cutting service',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    description: 'Duration in minutes',
    example: 60,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  duration!: number; // in minutes

  @ApiProperty({
    description: 'Price in cents',
    example: 5000,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  price!: number;

  @ApiProperty({
    description: 'Maximum capacity',
    example: 5,
    required: false,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  capacity?: number;

  @ApiProperty({
    description: 'Category UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  categoryId!: string;
}

export class UpdateServiceDto {
  @ApiProperty({
    description: 'Service name',
    example: 'Hair Cutting',
    required: false,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  @IsOptional()
  name?: string;

  @ApiProperty({
    description: 'Service description',
    example: 'Professional hair cutting service',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @ApiProperty({
    description: 'Duration in minutes',
    example: 60,
    required: false,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  duration?: number;

  @ApiProperty({
    description: 'Price in cents',
    example: 5000,
    required: false,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  price?: number;

  @ApiProperty({
    description: 'Maximum capacity',
    example: 5,
    required: false,
  })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  capacity?: number;

  @ApiProperty({
    description: 'Category UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @ApiProperty({
    description: 'Whether service is active',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class CreateCategoryDto {
  @ApiProperty({
    description: 'Category name',
    example: 'Hair Care',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @ApiProperty({
    description: 'Category description',
    example: 'All hair-related services',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;
}

export class UpdateCategoryDto {
  @ApiProperty({
    description: 'Category name',
    example: 'Hair Care',
    required: false,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  @IsOptional()
  name?: string;

  @ApiProperty({
    description: 'Category description',
    example: 'All hair-related services',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;
}

export class ServiceQueryDto {
  @ApiProperty({
    description: 'Number of records to skip (pagination)',
    example: 0,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  skip?: number;

  @ApiProperty({
    description: 'Number of records to take (pagination)',
    example: 10,
    required: false,
  })
  @IsOptional()
  @Type(() => Number)
  @IsPositive()
  take?: number;

  @ApiProperty({
    description: 'Filter by category UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @ApiProperty({
    description: 'Filter by provider UUID',
    example: '123e4567-e89b-12d3-a456-426614174000',
    required: false,
  })
  @IsUUID()
  @IsOptional()
  providerId?: string;

  @ApiProperty({
    description: 'Filter by active status',
    example: true,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  isActive?: boolean;

  @ApiProperty({
    description: 'Search by service name',
    example: 'haircut',
    required: false,
  })
  @IsString()
  @IsOptional()
  search?: string;
}
