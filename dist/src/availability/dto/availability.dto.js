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
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetAvailableSlotsDto = exports.CreateBlockedDateDto = exports.UpdateAvailabilityDto = exports.CreateAvailabilityDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
class CreateAvailabilityDto {
    dayOfWeek;
    startTime;
    endTime;
    isRecurring;
}
exports.CreateAvailabilityDto = CreateAvailabilityDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Day of week for availability',
        enum: client_1.DayOfWeek,
        example: 'MONDAY',
    }),
    (0, class_validator_1.IsEnum)(client_1.DayOfWeek),
    __metadata("design:type", String)
], CreateAvailabilityDto.prototype, "dayOfWeek", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Start time in HH:mm format',
        example: '09:00',
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
        message: 'startTime must be in HH:mm format',
    }),
    __metadata("design:type", String)
], CreateAvailabilityDto.prototype, "startTime", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'End time in HH:mm format',
        example: '17:00',
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
        message: 'endTime must be in HH:mm format',
    }),
    __metadata("design:type", String)
], CreateAvailabilityDto.prototype, "endTime", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Whether availability is recurring',
        example: true,
        required: false,
    }),
    (0, class_validator_1.IsBoolean)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Boolean)
], CreateAvailabilityDto.prototype, "isRecurring", void 0);
class UpdateAvailabilityDto {
    startTime;
    endTime;
    isRecurring;
}
exports.UpdateAvailabilityDto = UpdateAvailabilityDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Start time in HH:mm format',
        example: '09:00',
        required: false,
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
        message: 'startTime must be in HH:mm format',
    }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateAvailabilityDto.prototype, "startTime", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'End time in HH:mm format',
        example: '17:00',
        required: false,
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, {
        message: 'endTime must be in HH:mm format',
    }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateAvailabilityDto.prototype, "endTime", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Whether availability is recurring',
        example: true,
        required: false,
    }),
    (0, class_validator_1.IsBoolean)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Boolean)
], UpdateAvailabilityDto.prototype, "isRecurring", void 0);
class CreateBlockedDateDto {
    date;
    reason;
}
exports.CreateBlockedDateDto = CreateBlockedDateDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Date to block (ISO 8601 format)',
        example: '2024-01-20',
    }),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateBlockedDateDto.prototype, "date", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Reason for blocking the date',
        example: 'Holiday',
        required: false,
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateBlockedDateDto.prototype, "reason", void 0);
class GetAvailableSlotsDto {
    startDate;
    endDate;
    providerId;
}
exports.GetAvailableSlotsDto = GetAvailableSlotsDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Start date for availability search (ISO 8601 format)',
        example: '2024-01-20',
    }),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], GetAvailableSlotsDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'End date for availability search (ISO 8601 format)',
        example: '2024-01-31',
    }),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], GetAvailableSlotsDto.prototype, "endDate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Filter by provider UUID',
        example: '123e4567-e89b-12d3-a456-426614174000',
        required: false,
    }),
    (0, class_validator_1.IsUUID)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], GetAvailableSlotsDto.prototype, "providerId", void 0);
//# sourceMappingURL=availability.dto.js.map