import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentIntentDto, RefundPaymentDto, PaymentWebhookDto, PaymentIntent } from './dto/payment.dto';
import { Payment, BookingStatus, Role } from '@prisma/client';
export type PaymentWithBooking = Payment & {
    booking: {
        id: string;
        userId: string;
        status: BookingStatus;
        service: {
            providerId: string;
        };
    };
};
export declare class PaymentsService {
    private readonly prisma;
    private readonly configService;
    private readonly logger;
    constructor(prisma: PrismaService, configService: ConfigService);
    createPaymentIntent(createPaymentIntentDto: CreatePaymentIntentDto, userId: string): Promise<PaymentIntent>;
    getPaymentByBookingId(bookingId: string, userId: string, userRole: Role): Promise<PaymentWithBooking>;
    handleWebhook(webhookDto: PaymentWebhookDto): Promise<{
        received: boolean;
    }>;
    refundPayment(bookingId: string, refundDto: RefundPaymentDto, userId: string, userRole: Role): Promise<Payment>;
    private handlePaymentSuccess;
    private handlePaymentFailure;
    private handleRefundComplete;
}
