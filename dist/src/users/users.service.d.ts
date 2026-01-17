import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto, UpdateUserDto, ChangePasswordDto } from './dto/user.dto';
import { User } from '@prisma/client';
export type SafeUser = Omit<User, 'password' | 'passwordResetToken' | 'passwordResetExpires'>;
export declare class UsersService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findById(id: string): Promise<SafeUser>;
    findAll(skip?: number, take?: number): Promise<{
        users: SafeUser[];
        total: number;
    }>;
    updateProfile(userId: string, updateProfileDto: UpdateProfileDto): Promise<SafeUser>;
    updateUser(userId: string, updateUserDto: UpdateUserDto, requesterId: string): Promise<SafeUser>;
    changePassword(userId: string, changePasswordDto: ChangePasswordDto): Promise<{
        message: string;
    }>;
    deleteUser(userId: string): Promise<{
        message: string;
    }>;
}
