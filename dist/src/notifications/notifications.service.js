"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var NotificationsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const nodemailer = __importStar(require("nodemailer"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const handlebars_1 = __importDefault(require("handlebars"));
let NotificationsService = NotificationsService_1 = class NotificationsService {
    configService;
    logger = new common_1.Logger(NotificationsService_1.name);
    transporter;
    templates = new Map();
    baseTemplate = null;
    constructor(configService) {
        this.configService = configService;
        this.transporter = nodemailer.createTransport({
            host: this.configService.get('SMTP_HOST'),
            port: this.configService.get('SMTP_PORT'),
            secure: false,
            auth: {
                user: this.configService.get('SMTP_USER'),
                pass: this.configService.get('SMTP_PASS'),
            },
        });
        this.loadTemplates();
    }
    loadTemplates() {
        const templatesDir = path.join(__dirname, 'templates');
        try {
            const basePath = path.join(templatesDir, 'base.hbs');
            if (fs.existsSync(basePath)) {
                const baseContent = fs.readFileSync(basePath, 'utf-8');
                this.baseTemplate = handlebars_1.default.compile(baseContent);
            }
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
                    this.templates.set(templateName, handlebars_1.default.compile(content));
                }
            }
        }
        catch (error) {
            this.logger.warn('Could not load email templates, using fallback');
        }
    }
    renderTemplate(template, context) {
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
    async sendEmail(options) {
        try {
            const html = this.renderTemplate(options.template, options.context);
            await this.transporter.sendMail({
                from: this.configService.get('SMTP_FROM'),
                to: options.to,
                subject: options.subject,
                html,
            });
            this.logger.log(`Email sent to ${options.to}: ${options.subject}`);
            return true;
        }
        catch (error) {
            this.logger.error(`Failed to send email to ${options.to}`, error);
            return false;
        }
    }
    async sendBookingConfirmation(data) {
        const { booking } = data;
        const frontendUrl = this.configService.get('FRONTEND_URL');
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
    async sendBookingReminder(data) {
        const { booking } = data;
        const frontendUrl = this.configService.get('FRONTEND_URL');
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
    async sendBookingCancellation(data, cancelledByProvider, refundAmount) {
        const { booking } = data;
        const frontendUrl = this.configService.get('FRONTEND_URL');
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
    async sendPasswordResetEmail(email, userName, resetToken) {
        const frontendUrl = this.configService.get('FRONTEND_URL');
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
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = NotificationsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map