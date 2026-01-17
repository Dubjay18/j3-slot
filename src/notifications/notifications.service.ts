import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as fs from 'fs';
import * as path from 'path';
import Handlebars from 'handlebars';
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

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private transporter: nodemailer.Transporter;
  private templates: Map<string, Handlebars.TemplateDelegate> = new Map();
  private baseTemplate: Handlebars.TemplateDelegate | null = null;

  constructor(private readonly configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('SMTP_HOST'),
      port: this.configService.get<number>('SMTP_PORT'),
      secure: false,
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });

    this.loadTemplates();
  }

  private loadTemplates(): void {
    const templatesDir = path.join(__dirname, 'templates');

    try {
      // Load base template
      const basePath = path.join(templatesDir, 'base.hbs');
      if (fs.existsSync(basePath)) {
        const baseContent = fs.readFileSync(basePath, 'utf-8');
        this.baseTemplate = Handlebars.compile(baseContent);
      }

      // Load all other templates
      const templateFiles = [
        'booking-confirmation',
        'booking-reminder',
        'booking-cancellation',
        'password-reset',
      ];

      for (const templateName of templateFiles) {
        const templatePath = path.join(templatesDir, `${templateName}.hbs`);
        if (fs.existsSync(templatePath)) {
          const content = fs.readFileSync(templatePath, 'utf-8');
          this.templates.set(templateName, Handlebars.compile(content));
        }
      }
    } catch (error) {
      this.logger.warn('Could not load email templates, using fallback');
    }
  }

  private renderTemplate(
    template: string,
    context: Record<string, unknown>,
  ): string {
    const templateFn = this.templates.get(template);

    if (!templateFn) {
      return `<p>${JSON.stringify(context)}</p>`;
    }

    const body = templateFn(context);

    if (this.baseTemplate) {
      return this.baseTemplate({ ...context, body });
    }

    return body;
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      const html = this.renderTemplate(options.template, options.context);

      await this.transporter.sendMail({
        from: this.configService.get<string>('SMTP_FROM'),
        to: options.to,
        subject: options.subject,
        html,
      });

      this.logger.log(`Email sent to ${options.to}: ${options.subject}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}`, error);
      return false;
    }
  }

  async sendBookingConfirmation(data: BookingEmailData): Promise<boolean> {
    const { booking } = data;
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    return this.sendEmail({
      to: booking.user.email,
      subject: 'Booking Confirmation',
      template: 'booking-confirmation',
      context: {
        customerName: `${booking.user.firstName} ${booking.user.lastName}`,
        serviceName: booking.service.name,
        providerName: `${booking.service.provider.firstName} ${booking.service.provider.lastName}`,
        date: booking.startTime.toLocaleDateString(),
        startTime: booking.startTime.toLocaleTimeString(),
        endTime: booking.endTime.toLocaleTimeString(),
        totalPrice: booking.totalPrice.toString(),
        notes: booking.notes,
        bookingUrl: `${frontendUrl}/bookings/${booking.id}`,
      },
    });
  }

  async sendBookingReminder(data: BookingEmailData): Promise<boolean> {
    const { booking } = data;
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    return this.sendEmail({
      to: booking.user.email,
      subject: 'Booking Reminder',
      template: 'booking-reminder',
      context: {
        customerName: `${booking.user.firstName} ${booking.user.lastName}`,
        serviceName: booking.service.name,
        providerName: `${booking.service.provider.firstName} ${booking.service.provider.lastName}`,
        date: booking.startTime.toLocaleDateString(),
        startTime: booking.startTime.toLocaleTimeString(),
        endTime: booking.endTime.toLocaleTimeString(),
        location: 'TBD',
        bookingUrl: `${frontendUrl}/bookings/${booking.id}`,
      },
    });
  }

  async sendBookingCancellation(
    data: BookingEmailData,
    cancelledByProvider: boolean,
    refundAmount?: number,
  ): Promise<boolean> {
    const { booking } = data;
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    return this.sendEmail({
      to: booking.user.email,
      subject: 'Booking Cancelled',
      template: 'booking-cancellation',
      context: {
        customerName: `${booking.user.firstName} ${booking.user.lastName}`,
        serviceName: booking.service.name,
        date: booking.startTime.toLocaleDateString(),
        startTime: booking.startTime.toLocaleTimeString(),
        endTime: booking.endTime.toLocaleTimeString(),
        cancelledByProvider,
        refundAmount: refundAmount?.toString(),
        rebookUrl: `${frontendUrl}/services/${booking.serviceId}`,
      },
    });
  }

  async sendPasswordResetEmail(
    email: string,
    userName: string,
    resetToken: string,
  ): Promise<boolean> {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL');

    return this.sendEmail({
      to: email,
      subject: 'Password Reset Request',
      template: 'password-reset',
      context: {
        userName,
        resetUrl: `${frontendUrl}/reset-password?token=${resetToken}`,
        requestTime: new Date().toLocaleString(),
        ipAddress: 'N/A',
      },
    });
  }
}
