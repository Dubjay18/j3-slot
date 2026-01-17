import { Role } from '@prisma/client';
export declare class UpdateProfileDto {
    firstName?: string;
    lastName?: string;
}
export declare class UpdateUserDto extends UpdateProfileDto {
    isActive?: boolean;
    role?: Role;
}
export declare class ChangePasswordDto {
    currentPassword: string;
    newPassword: string;
}
