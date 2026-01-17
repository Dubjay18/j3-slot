import type { Request } from 'express';
import { PaymentsService, PaymentWithBooking } from './payments.service';
import { CreatePaymentIntentDto, RefundPaymentDto, PaymentWebhookDto, PaymentIntent } from './dto/payment.dto';
import type { User, Payment } from '@prisma/client';
export declare class PaymentsController {
    private readonly paymentsService;
    constructor(paymentsService: PaymentsService);
    createPaymentIntent(createPaymentIntentDto: CreatePaymentIntentDto, user: User): Promise<PaymentIntent>;
    getPaymentByBookingId(bookingId: string, user: User): Promise<PaymentWithBooking>;
    refundPayment(bookingId: string, refundDto: RefundPaymentDto, user: User): Promise<Payment>;
    handleWebhook(webhookDto: PaymentWebhookDto, _signature: string, _req: Request): Promise<{
        received: boolean;
    }>;
}
