import { ConfigService } from '@nestjs/config';
import { Booking, Service, User } from '@prisma/client';
export interface EmailOptions {
    to: string;
    subject: string;
    template: string;
    context: Record<string, unknown>;
}
export interface BookingEmailData {
    booking: Booking & {
        service: Service & {
            provider: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
        };
        user: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
    };
}
export declare class NotificationsService {
    private readonly configService;
    private readonly logger;
    private transporter;
    private templates;
    private baseTemplate;
    constructor(configService: ConfigService);
    private loadTemplates;
    private renderTemplate;
    sendEmail(options: EmailOptions): Promise<boolean>;
    sendBookingConfirmation(data: BookingEmailData): Promise<boolean>;
    sendBookingReminder(data: BookingEmailData): Promise<boolean>;
    sendBookingCancellation(data: BookingEmailData, cancelledByProvider: boolean, refundAmount?: number): Promise<boolean>;
    sendPasswordResetEmail(email: string, userName: string, resetToken: string): Promise<boolean>;
}
