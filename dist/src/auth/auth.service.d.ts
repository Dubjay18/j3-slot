import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { RegisterDto, ForgotPasswordDto, ResetPasswordDto } from './dto/auth.dto';
import { User } from '@prisma/client';
import { JwtPayload } from './strategies/jwt.strategy';
export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}
export interface AuthResponse extends AuthTokens {
    user: Omit<User, 'password' | 'passwordResetToken' | 'passwordResetExpires'>;
}
export declare class AuthService {
    private readonly prisma;
    private readonly jwtService;
    private readonly configService;
    private readonly notificationsService;
    constructor(prisma: PrismaService, jwtService: JwtService, configService: ConfigService, notificationsService: NotificationsService);
    register(registerDto: RegisterDto): Promise<AuthResponse>;
    validateUser(email: string, password: string): Promise<User | null>;
    login(user: User): Promise<AuthResponse>;
    refreshTokens(payload: JwtPayload): Promise<AuthTokens>;
    forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<{
        message: string;
    }>;
    resetPassword(resetPasswordDto: ResetPasswordDto): Promise<{
        message: string;
    }>;
    private generateTokens;
}
