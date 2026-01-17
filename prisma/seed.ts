import 'dotenv/config';
import { PrismaClient, Role, DayOfWeek } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const connectionString =
  process.env['DATABASE_URL'] ||
  'postgresql://postgres:postgres@localhost:5432/booking_db?schema=public';
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main(): Promise<void> {
  console.log('Seeding database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: Role.ADMIN,
    },
  });
  console.log('Created admin user:', admin.email);

  // Create provider user
  const providerPassword = await bcrypt.hash('provider123', 10);
  const provider = await prisma.user.upsert({
    where: { email: 'provider@example.com' },
    update: {},
    create: {
      email: 'provider@example.com',
      password: providerPassword,
      firstName: 'John',
      lastName: 'Provider',
      role: Role.PROVIDER,
    },
  });
  console.log('Created provider user:', provider.email);

  // Create customer user
  const customerPassword = await bcrypt.hash('customer123', 10);
  const customer = await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      email: 'customer@example.com',
      password: customerPassword,
      firstName: 'Jane',
      lastName: 'Customer',
      role: Role.CUSTOMER,
    },
  });
  console.log('Created customer user:', customer.email);

  // Create categories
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

  // Get created categories
  const haircutCategory = await prisma.category.findUnique({
    where: { name: 'Haircut & Styling' },
  });
  const massageCategory = await prisma.category.findUnique({
    where: { name: 'Massage & Spa' },
  });

  if (haircutCategory && massageCategory) {
    // Create services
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

  // Create provider availability (Mon-Fri, 9am-5pm)
  const weekdays = [
    DayOfWeek.MONDAY,
    DayOfWeek.TUESDAY,
    DayOfWeek.WEDNESDAY,
    DayOfWeek.THURSDAY,
    DayOfWeek.FRIDAY,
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
