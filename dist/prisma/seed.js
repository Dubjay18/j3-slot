"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const client_1 = require("@prisma/client");
const adapter_pg_1 = require("@prisma/adapter-pg");
const bcrypt = __importStar(require("bcrypt"));
const connectionString = process.env['DATABASE_URL'] ||
    'postgresql://postgres:postgres@localhost:5432/booking_db?schema=public';
const adapter = new adapter_pg_1.PrismaPg({ connectionString });
const prisma = new client_1.PrismaClient({ adapter });
async function main() {
    console.log('Seeding database...');
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.upsert({
        where: { email: 'admin@example.com' },
        update: {},
        create: {
            email: 'admin@example.com',
            password: adminPassword,
            firstName: 'Admin',
            lastName: 'User',
            role: client_1.Role.ADMIN,
        },
    });
    console.log('Created admin user:', admin.email);
    const providerPassword = await bcrypt.hash('provider123', 10);
    const provider = await prisma.user.upsert({
        where: { email: 'provider@example.com' },
        update: {},
        create: {
            email: 'provider@example.com',
            password: providerPassword,
            firstName: 'John',
            lastName: 'Provider',
            role: client_1.Role.PROVIDER,
        },
    });
    console.log('Created provider user:', provider.email);
    const customerPassword = await bcrypt.hash('customer123', 10);
    const customer = await prisma.user.upsert({
        where: { email: 'customer@example.com' },
        update: {},
        create: {
            email: 'customer@example.com',
            password: customerPassword,
            firstName: 'Jane',
            lastName: 'Customer',
            role: client_1.Role.CUSTOMER,
        },
    });
    console.log('Created customer user:', customer.email);
    const categories = [
        {
            name: 'Haircut & Styling',
            description: 'Hair cutting, styling, and treatment services',
        },
        {
            name: 'Massage & Spa',
            description: 'Relaxation and therapeutic massage services',
        },
        {
            name: 'Fitness & Training',
            description: 'Personal training and fitness classes',
        },
        {
            name: 'Medical Consultation',
            description: 'Doctor appointments and medical consultations',
        },
        {
            name: 'Home Services',
            description: 'Home repair and maintenance services',
        },
    ];
    for (const category of categories) {
        await prisma.category.upsert({
            where: { name: category.name },
            update: {},
            create: category,
        });
    }
    console.log('Created categories');
    const haircutCategory = await prisma.category.findUnique({
        where: { name: 'Haircut & Styling' },
    });
    const massageCategory = await prisma.category.findUnique({
        where: { name: 'Massage & Spa' },
    });
    if (haircutCategory && massageCategory) {
        const services = [
            {
                name: "Men's Haircut",
                description: "Professional men's haircut with styling",
                duration: 30,
                price: 35.0,
                capacity: 1,
                categoryId: haircutCategory.id,
                providerId: provider.id,
            },
            {
                name: "Women's Haircut",
                description: "Professional women's haircut with styling",
                duration: 60,
                price: 65.0,
                capacity: 1,
                categoryId: haircutCategory.id,
                providerId: provider.id,
            },
            {
                name: 'Swedish Massage',
                description: '60-minute relaxation massage',
                duration: 60,
                price: 80.0,
                capacity: 1,
                categoryId: massageCategory.id,
                providerId: provider.id,
            },
            {
                name: 'Deep Tissue Massage',
                description: '90-minute therapeutic deep tissue massage',
                duration: 90,
                price: 120.0,
                capacity: 1,
                categoryId: massageCategory.id,
                providerId: provider.id,
            },
        ];
        for (const service of services) {
            await prisma.service.create({
                data: service,
            });
        }
        console.log('Created services');
    }
    const weekdays = [
        client_1.DayOfWeek.MONDAY,
        client_1.DayOfWeek.TUESDAY,
        client_1.DayOfWeek.WEDNESDAY,
        client_1.DayOfWeek.THURSDAY,
        client_1.DayOfWeek.FRIDAY,
    ];
    for (const day of weekdays) {
        await prisma.availability.upsert({
            where: {
                providerId_dayOfWeek_startTime_endTime: {
                    providerId: provider.id,
                    dayOfWeek: day,
                    startTime: '09:00',
                    endTime: '17:00',
                },
            },
            update: {},
            create: {
                providerId: provider.id,
                dayOfWeek: day,
                startTime: '09:00',
                endTime: '17:00',
                isRecurring: true,
            },
        });
    }
    console.log('Created provider availability');
    console.log('Seeding completed!');
}
main()
    .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map