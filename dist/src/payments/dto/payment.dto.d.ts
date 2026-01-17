import { PaymentStatus } from '@prisma/client';
export declare class CreatePaymentIntentDto {
    bookingId: string;
    paymentMethod?: string;
}
export declare class RefundPaymentDto {
    amount?: number;
    reason?: string;
}
export declare class PaymentWebhookDto {
    type: string;
    transactionId: string;
    status: PaymentStatus;
    amount: number;
    bookingId?: string;
}
export interface PaymentIntent {
    id: string;
    clientSecret: string;
    amount: number;
    currency: string;
    status: string;
}
