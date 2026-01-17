import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import {
  UpdateProfileDto,
  UpdateUserDto,
  ChangePasswordDto,
} from './dto/user.dto';
import { User } from '@prisma/client';

export type SafeUser = Omit<
  User,
  'password' | 'passwordResetToken' | 'passwordResetExpires'
>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<SafeUser> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { password, passwordResetToken, passwordResetExpires, ...safeUser } =
      user;
    return safeUser;
  }

  async findAll(
    skip = 0,
    take = 10,
  ): Promise<{ users: SafeUser[]; total: number }> {
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count(),
    ]);

    const safeUsers = users.map((user) => {
      const {
        password,
        passwordResetToken,
        passwordResetExpires,
        ...safeUser
      } = user;
      return safeUser;
    });

    return { users: safeUsers, total };
  }

  async updateProfile(
    userId: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<SafeUser> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateProfileDto,
    });

    const { password, passwordResetToken, passwordResetExpires, ...safeUser } =
      user;
    return safeUser;
  }

  async updateUser(
    userId: string,
    updateUserDto: UpdateUserDto,
    requesterId: string,
  ): Promise<SafeUser> {
    // Prevent users from modifying their own role
    if (userId === requesterId && updateUserDto.role) {
      throw new ForbiddenException('Cannot modify your own role');
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateUserDto,
    });

    const { password, passwordResetToken, passwordResetExpires, ...safeUser } =
      user;
    return safeUser;
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      changePasswordDto.currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(changePasswordDto.newPassword, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Password changed successfully' };
  }

  async deleteUser(userId: string): Promise<{ message: string }> {
    await this.prisma.user.delete({
      where: { id: userId },
    });

    return { message: 'User deleted successfully' };
  }
}
