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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlockedDatesController = exports.AvailabilityController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const availability_service_1 = require("./availability.service");
const availability_dto_1 = require("./dto/availability.dto");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
const public_decorator_1 = require("../common/decorators/public.decorator");
const roles_guard_1 = require("../auth/guards/roles.guard");
const client_1 = require("@prisma/client");
let AvailabilityController = class AvailabilityController {
    availabilityService;
    constructor(availabilityService) {
        this.availabilityService = availabilityService;
    }
    async getAvailableSlots(serviceId, query) {
        return this.availabilityService.getAvailableSlots(serviceId, query);
    }
    async createAvailability(createAvailabilityDto, user) {
        return this.availabilityService.createAvailability(createAvailabilityDto, user.id);
    }
    async getProviderAvailability(providerId) {
        return this.availabilityService.findProviderAvailability(providerId);
    }
    async updateAvailability(id, updateAvailabilityDto, user) {
        return this.availabilityService.updateAvailability(id, updateAvailabilityDto, user.id);
    }
    async deleteAvailability(id, user) {
        return this.availabilityService.deleteAvailability(id, user.id);
    }
};
exports.AvailabilityController = AvailabilityController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(':serviceId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get available time slots for a service' }),
    __param(0, (0, common_1.Param)('serviceId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, availability_dto_1.GetAvailableSlotsDto]),
    __metadata("design:returntype", Promise)
], AvailabilityController.prototype, "getAvailableSlots", null);
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiBearerAuth)('access-token'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.PROVIDER, client_1.Role.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: 'Create availability slot' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [availability_dto_1.CreateAvailabilityDto, Object]),
    __metadata("design:returntype", Promise)
], AvailabilityController.prototype, "createAvailability", null);
__decorate([
    (0, common_1.Get)('provider/:providerId'),
    (0, swagger_1.ApiOperation)({ summary: "Get provider's availability schedule" }),
    __param(0, (0, common_1.Param)('providerId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AvailabilityController.prototype, "getProviderAvailability", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiBearerAuth)('access-token'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.PROVIDER, client_1.Role.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: 'Update availability' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, availability_dto_1.UpdateAvailabilityDto, Object]),
    __metadata("design:returntype", Promise)
], AvailabilityController.prototype, "updateAvailability", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiBearerAuth)('access-token'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.PROVIDER, client_1.Role.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: 'Delete availability' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AvailabilityController.prototype, "deleteAvailability", null);
exports.AvailabilityController = AvailabilityController = __decorate([
    (0, common_1.Controller)('availability'),
    (0, swagger_1.ApiTags)('Availability'),
    __metadata("design:paramtypes", [availability_service_1.AvailabilityService])
], AvailabilityController);
let BlockedDatesController = class BlockedDatesController {
    availabilityService;
    constructor(availabilityService) {
        this.availabilityService = availabilityService;
    }
    async createBlockedDate(createBlockedDateDto, user) {
        return this.availabilityService.createBlockedDate(createBlockedDateDto, user.id);
    }
    async getProviderBlockedDates(providerId) {
        return this.availabilityService.findProviderBlockedDates(providerId);
    }
    async deleteBlockedDate(id, user) {
        return this.availabilityService.deleteBlockedDate(id, user.id);
    }
};
exports.BlockedDatesController = BlockedDatesController;
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiBearerAuth)('access-token'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.PROVIDER, client_1.Role.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: 'Create blocked date' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [availability_dto_1.CreateBlockedDateDto, Object]),
    __metadata("design:returntype", Promise)
], BlockedDatesController.prototype, "createBlockedDate", null);
__decorate([
    (0, common_1.Get)('provider/:providerId'),
    (0, swagger_1.ApiOperation)({ summary: "Get provider's blocked dates" }),
    __param(0, (0, common_1.Param)('providerId', common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], BlockedDatesController.prototype, "getProviderBlockedDates", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiBearerAuth)('access-token'),
    (0, common_1.UseGuards)(roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(client_1.Role.PROVIDER, client_1.Role.ADMIN),
    (0, swagger_1.ApiOperation)({ summary: 'Delete blocked date' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], BlockedDatesController.prototype, "deleteBlockedDate", null);
exports.BlockedDatesController = BlockedDatesController = __decorate([
    (0, common_1.Controller)('blocked-dates'),
    (0, swagger_1.ApiTags)('Blocked Dates'),
    __metadata("design:paramtypes", [availability_service_1.AvailabilityService])
], BlockedDatesController);
//# sourceMappingURL=availability.controller.js.map