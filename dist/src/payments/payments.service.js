"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var PaymentsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const uuid_1 = require("uuid");
const prisma_service_1 = require("../prisma/prisma.service");
const client_1 = require("@prisma/client");
let PaymentsService = PaymentsService_1 = class PaymentsService {
    prisma;
    configService;
    logger = new common_1.Logger(PaymentsService_1.name);
    constructor(prisma, configService) {
        this.prisma = prisma;
        this.configService = configService;
    }
    async createPaymentIntent(createPaymentIntentDto, userId) {
        const booking = await this.prisma.booking.findUnique({
            where: { id: createPaymentIntentDto.bookingId },
            include: { payment: true },
        });
        if (!booking) {
            throw new common_1.NotFoundException('Booking not found');
        }
        if (booking.userId !== userId) {
            throw new common_1.ForbiddenException('You can only pay for your own bookings');
        }
        if (booking.payment) {
            throw new common_1.BadRequestException('Payment already exists for this booking');
        }
        if (booking.status === client_1.BookingStatus.CANCELLED) {
            throw new common_1.BadRequestException('Cannot pay for a cancelled booking');
        }
        const transactionId = `pi_${(0, uuid_1.v4)().replace(/-/g, '')}`;
        const clientSecret = `${transactionId}_secret_${(0, uuid_1.v4)().replace(/-/g, '')}`;
        await this.prisma.payment.create({
            data: {
                bookingId: booking.id,
                amount: booking.totalPrice,
                status: client_1.PaymentStatus.PENDING,
                paymentMethod: createPaymentIntentDto.paymentMethod ?? 'card',
                transactionId,
            },
        });
        return {
            id: transactionId,
            clientSecret,
            amount: Number(booking.totalPrice) * 100,
            currency: 'usd',
            status: 'requires_payment_method',
        };
    }
    async getPaymentByBookingId(bookingId, userId, userRole) {
        const payment = await this.prisma.payment.findUnique({
            where: { bookingId },
            include: {
                booking: {
                    select: {
                        id: true,
                        userId: true,
                        status: true,
                        service: {
                            select: {
                                providerId: true,
                            },
                        },
                    },
                },
            },
        });
        if (!payment) {
            throw new common_1.NotFoundException('Payment not found');
        }
        const isOwner = payment.booking.userId === userId;
        const isProvider = payment.booking.service.providerId === userId;
        const isAdmin = userRole === client_1.Role.ADMIN;
        if (!isOwner && !isProvider && !isAdmin) {
            throw new common_1.ForbiddenException('You do not have access to this payment');
        }
        return payment;
    }
    async handleWebhook(webhookDto) {
        this.logger.log(`Received webhook: ${webhookDto.type}`);
        const payment = await this.prisma.payment.findUnique({
            where: { transactionId: webhookDto.transactionId },
            include: { booking: true },
        });
        if (!payment) {
            this.logger.warn(`Payment not found for transaction: ${webhookDto.transactionId}`);
            return { received: true };
        }
        switch (webhookDto.type) {
            case 'payment_intent.succeeded':
                await this.handlePaymentSuccess(payment.id, payment.booking.id);
                break;
            case 'payment_intent.payment_failed':
                await this.handlePaymentFailure(payment.id);
                break;
            case 'charge.refunded':
                await this.handleRefundComplete(payment.id, webhookDto.amount);
                break;
            default:
                this.logger.log(`Unhandled webhook type: ${webhookDto.type}`);
        }
        return { received: true };
    }
    async refundPayment(bookingId, refundDto, userId, userRole) {
        const payment = await this.prisma.payment.findUnique({
            where: { bookingId },
            include: {
                booking: {
                    include: {
                        service: true,
                    },
                },
            },
        });
        if (!payment) {
            throw new common_1.NotFoundException('Payment not found');
        }
        const isProvider = payment.booking.service.providerId === userId;
        const isAdmin = userRole === client_1.Role.ADMIN;
        if (!isProvider && !isAdmin) {
            throw new common_1.ForbiddenException('Only the provider or admin can process refunds');
        }
        if (payment.status !== client_1.PaymentStatus.COMPLETED) {
            throw new common_1.BadRequestException('Can only refund completed payments');
        }
        const refundAmount = refundDto.amount ?? Number(payment.amount);
        if (refundAmount > Number(payment.amount)) {
            throw new common_1.BadRequestException('Refund amount exceeds payment amount');
        }
        const updatedPayment = await this.prisma.payment.update({
            where: { id: payment.id },
            data: {
                status: client_1.PaymentStatus.REFUNDED,
                refundAmount: refundAmount,
                refundReason: refundDto.reason,
            },
        });
        if (refundAmount === Number(payment.amount)) {
            await this.prisma.booking.update({
                where: { id: bookingId },
                data: { status: client_1.BookingStatus.CANCELLED },
            });
        }
        return updatedPayment;
    }
    async handlePaymentSuccess(paymentId, bookingId) {
        await this.prisma.$transaction([
            this.prisma.payment.update({
                where: { id: paymentId },
                data: { status: client_1.PaymentStatus.COMPLETED },
            }),
            this.prisma.booking.update({
                where: { id: bookingId },
                data: { status: client_1.BookingStatus.CONFIRMED },
            }),
        ]);
        this.logger.log(`Payment ${paymentId} completed successfully`);
    }
    async handlePaymentFailure(paymentId) {
        await this.prisma.payment.update({
            where: { id: paymentId },
            data: { status: client_1.PaymentStatus.FAILED },
        });
        this.logger.log(`Payment ${paymentId} failed`);
    }
    async handleRefundComplete(paymentId, amount) {
        await this.prisma.payment.update({
            where: { id: paymentId },
            data: {
                status: client_1.PaymentStatus.REFUNDED,
                refundAmount: amount,
            },
        });
        this.logger.log(`Payment ${paymentId} refunded`);
    }
};
exports.PaymentsService = PaymentsService;
exports.PaymentsService = PaymentsService = PaymentsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], PaymentsService);
//# sourceMappingURL=payments.service.js.map