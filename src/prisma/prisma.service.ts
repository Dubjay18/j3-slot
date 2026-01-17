import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('PrismaService');
  private prismaClient: PrismaClient;

  constructor(private configService: ConfigService) {
    const connectionString = configService.get<string>('DATABASE_URL');
    const adapter = new PrismaPg({ connectionString });
    this.prismaClient = new PrismaClient({ adapter });
    this.logger.debug(
      `Initializing Prisma with connection: ${connectionString?.split('@')[1] || 'unknown'}`,
    );
  }

  async onModuleInit(): Promise<void> {
    this.logger.log('Connecting to database...');
    try {
      await this.prismaClient.$connect();
      this.logger.log('Successfully connected to database');
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to connect to database: ${errorMessage}`);
      throw error;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.prismaClient.$disconnect();
  }

  // Proxy model accessors
  get user() {
    return this.prismaClient.user;
  }

  get category() {
    return this.prismaClient.category;
  }

  get service() {
    return this.prismaClient.service;
  }

  get booking() {
    return this.prismaClient.booking;
  }

  get availability() {
    return this.prismaClient.availability;
  }

  get blockedDate() {
    return this.prismaClient.blockedDate;
  }

  get payment() {
    return this.prismaClient.payment;
  }

  // Proxy utility methods
  $transaction(arg: any, options?: any): any {
    return this.prismaClient.$transaction(arg, options);
  }

  $queryRaw(query: any, ...values: any[]): any {
    return this.prismaClient.$queryRaw(query, ...values);
  }

  $executeRaw(query: any, ...values: any[]): any {
    return this.prismaClient.$executeRaw(query, ...values);
  }

  $disconnect(): Promise<void> {
    return this.prismaClient.$disconnect();
  }

  $connect(): Promise<void> {
    return this.prismaClient.$connect();
  }
}
