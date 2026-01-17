import { AuthService, AuthResponse, AuthTokens } from './auth.service';
import { RegisterDto, LoginDto, ForgotPasswordDto, ResetPasswordDto } from './dto/auth.dto';
import type { User } from '@prisma/client';
import { JwtPayload } from './strategies/jwt.strategy';
interface RequestWithUser extends Request {
    user: User;
}
interface RequestWithPayload extends Request {
    user: JwtPayload;
}
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    register(registerDto: RegisterDto): Promise<AuthResponse>;
    login(_loginDto: LoginDto, req: RequestWithUser): Promise<AuthResponse>;
    refreshTokens(req: RequestWithPayload): Promise<AuthTokens>;
    forgotPassword(forgotPasswordDto: ForgotPasswordDto): Promise<{
        message: string;
    }>;
    resetPassword(resetPasswordDto: ResetPasswordDto): Promise<{
        message: string;
    }>;
}
export {};
