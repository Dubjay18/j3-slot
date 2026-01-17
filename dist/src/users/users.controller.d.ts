import { UsersService, SafeUser } from './users.service';
import { UpdateProfileDto, UpdateUserDto, ChangePasswordDto } from './dto/user.dto';
import type { User } from '@prisma/client';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    getProfile(user: User): Promise<SafeUser>;
    updateProfile(user: User, updateProfileDto: UpdateProfileDto): Promise<SafeUser>;
    changePassword(user: User, changePasswordDto: ChangePasswordDto): Promise<{
        message: string;
    }>;
    findAll(skip?: string, take?: string): Promise<{
        users: SafeUser[];
        total: number;
    }>;
    findOne(id: string): Promise<SafeUser>;
    updateUser(id: string, updateUserDto: UpdateUserDto, currentUser: User): Promise<SafeUser>;
    deleteUser(id: string): Promise<{
        message: string;
    }>;
}
