"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const config_1 = require("@nestjs/config");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
process.on('unhandledRejection', (reason, promise) => {
    console.error('[UNHANDLED REJECTION]', reason, promise);
    process.exit(1);
});
process.on('uncaughtException', (error) => {
    console.error('[UNCAUGHT EXCEPTION]', error);
    process.exit(1);
});
console.log('[MAIN] Modules imported successfully');
async function bootstrap() {
    console.log('[BOOTSTRAP] START');
    const logger = new common_1.Logger('Bootstrap');
    try {
        console.log('[BOOTSTRAP] About to create NestJS app');
        const app = await core_1.NestFactory.create(app_module_1.AppModule, {
            rawBody: true,
        });
        console.log('[BOOTSTRAP] App instance created');
        const configService = app.get(config_1.ConfigService);
        const port = configService.get('PORT') ?? 3000;
        console.log(`[BOOTSTRAP] Got port: ${port}`);
        app.enableCors({
            origin: configService.get('FRONTEND_URL') ?? 'http://localhost:3001',
            methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
            credentials: true,
        });
        app.setGlobalPrefix('api');
        const config = new swagger_1.DocumentBuilder()
            .setTitle('Booking API')
            .setDescription('A comprehensive booking backend system for managing appointments, services, providers, and customers.')
            .setVersion('1.0.0')
            .addTag('Authentication', 'User registration, login, and token management')
            .addTag('Users', 'User profile and account management')
            .addTag('Categories', 'Service categories')
            .addTag('Services', 'Bookable services and offerings')
            .addTag('Bookings', 'Appointment and booking management')
            .addTag('Availability', 'Provider schedule and availability management')
            .addTag('Blocked Dates', 'Provider vacation and blocked dates')
            .addTag('Payments', 'Payment processing and management')
            .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
            .addBasicAuth()
            .build();
        const document = swagger_1.SwaggerModule.createDocument(app, config);
        swagger_1.SwaggerModule.setup('api/docs', app, document, {
            swaggerOptions: {
                persistAuthorization: true,
                displayOperationId: true,
                defaultModelsExpandDepth: 2,
                defaultModelExpandDepth: 2,
            },
            customCss: '.swagger-ui .topbar { display: none }',
            customSiteTitle: 'Booking API - Swagger UI',
        });
        console.log(`[BOOTSTRAP] About to listen on port ${port}`);
        await app.listen(port);
        console.log(`[BOOTSTRAP] SUCCESS: App listening on http://localhost:${port}/api`);
        logger.log(`Application is running on: http://localhost:${port}/api`);
        logger.log(`Swagger docs available at: http://localhost:${port}/api/docs`);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const stack = error instanceof Error ? error.stack : '';
        console.error(`[BOOTSTRAP] FAILED: ${message}`);
        console.error(`[BOOTSTRAP] STACK:`, stack);
        logger.error(`Failed to start application: ${message}`);
        process.exit(1);
    }
}
console.log('[MAIN] About to call bootstrap');
bootstrap().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[MAIN] bootstrap rejected: ${message}`);
    process.exit(1);
});
console.log('[MAIN] bootstrap() called, exiting main execution');
//# sourceMappingURL=main.js.map