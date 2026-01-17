# Booking API - Setup and Usage Guide

## Overview

This is a complete NestJS booking system API with PostgreSQL database, JWT authentication, and comprehensive role-based access control. The system supports service providers, customers, and administrators with features for booking management, payments, availability scheduling, and email notifications.

## Prerequisites

- Node.js (v18+)
- Docker and Docker Compose
- npm or yarn

## Quick Start

### 1. Clone and Install Dependencies

```bash
cd booking
npm install
```

### 2. Start PostgreSQL Database

The project includes a `docker-compose.yml` that sets up a PostgreSQL database:

```bash
docker compose up -d
```

This will:

- Create a PostgreSQL 16 Alpine container
- Set up the `booking_db` database
- Create volumes for data persistence
- Expose the database on port 5432

Verify the database is running:

```bash
docker ps | grep booking-postgres
```

### 3. Set Up Database Schema

Generate the Prisma client:

```bash
npm run prisma:generate
```

Push the schema to the database:

```bash
npm run prisma:db:push
```

Or if you have migrations:

```bash
npm run prisma:migrate
```

### 4. Seed Database with Sample Data

```bash
npm run prisma:seed
```

This creates:

- **Admin User**: `admin@example.com` / `admin123`
- **Provider User**: `provider@example.com` / `provider123`
- **Customer User**: `customer@example.com` / `customer123`
- 5 service categories
- 4 sample services
- Provider availability schedule (Mon-Fri, 9am-5pm)

### 5. Start the Application

Development mode with hot reload:

```bash
npm run start:dev
```

Production mode:

```bash
npm run build
npm run start:prod
```

The API will be available at: `http://localhost:3000/api`

## Database Configuration

The database connection string in `.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/booking_db?schema=public"
```

If you need to change the database credentials, update:

- `docker-compose.yml` (POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB)
- `.env` (DATABASE_URL)

## Available Scripts

```bash
# Development
npm run start:dev          # Start with hot reload
npm run start:debug        # Start with debug mode

# Production
npm run build              # Compile TypeScript
npm run start:prod         # Run compiled application

# Testing
npm test                   # Run unit tests
npm test:watch             # Run tests in watch mode
npm test:cov               # Generate coverage report
npm test:e2e               # Run end-to-end tests

# Database
npm run prisma:generate    # Generate Prisma client
npm run prisma:migrate     # Create and apply migrations
npm run prisma:studio      # Open Prisma Studio (GUI)
npm run prisma:seed        # Seed database with sample data
npm run db:reset           # Reset database (caution: deletes all data)

# Code Quality
npm run format             # Format code with Prettier
npm run lint               # Lint and fix code
```

## Architecture

### Directory Structure

```
src/
├── auth/                  # Authentication & JWT
│   ├── strategies/        # Passport strategies
│   ├── guards/            # JWT & Role guards
│   └── dto/               # DTOs
├── users/                 # User management
├── services/              # Service catalog (haircut, massage, etc.)
├── bookings/              # Booking management
├── availability/          # Provider schedules & availability
├── payments/              # Payment processing
├── notifications/         # Email notifications
├── common/                # Shared filters, decorators, exceptions
└── prisma/                # Prisma service
```

### Core Features

#### Authentication

- JWT-based authentication with access & refresh tokens
- Local strategy for login
- Password reset with email verification
- Role-based access control (Admin, Provider, Customer)

#### Bookings

- Create, read, update, cancel bookings
- Recurring bookings support (weekly)
- Availability checking based on provider schedule
- Capacity management (multiple concurrent bookings)
- Status transitions (PENDING → CONFIRMED → COMPLETED/CANCELLED)

#### Services & Categories

- Service catalog management
- Category organization
- Provider association
- Service duration and pricing
- Activity status (active/inactive)

#### Availability

- Provider regular schedules (day of week + time)
- Blocked dates (holidays, days off)
- Available slots calculation
- Capacity-aware slot generation

#### Payments

- Payment intent creation
- Webhook handling (Stripe integration ready)
- Refund processing
- Payment status tracking

#### Notifications

- Booking confirmation emails
- Booking reminders
- Booking cancellation notifications
- Password reset emails
- Handlebars email templates

## API Endpoints

### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - Login with email/password
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token

### Users

- `GET /api/users/profile` - Get current user profile
- `PATCH /api/users/profile` - Update profile
- `PATCH /api/users/password` - Change password
- `GET /api/users` - List users (Admin only)
- `GET /api/users/:id` - Get user details (Admin only)
- `PATCH /api/users/:id` - Update user (Admin only)
- `DELETE /api/users/:id` - Delete user (Admin only)

### Services

- `POST /api/services` - Create service (Provider/Admin)
- `GET /api/services` - List all services (Public)
- `GET /api/services/:id` - Get service details (Public)
- `PATCH /api/services/:id` - Update service (Provider/Admin)
- `DELETE /api/services/:id` - Delete service (Provider/Admin)

### Categories

- `POST /api/categories` - Create category (Admin)
- `GET /api/categories` - List all categories (Public)
- `GET /api/categories/:id` - Get category (Public)
- `PATCH /api/categories/:id` - Update category (Admin)
- `DELETE /api/categories/:id` - Delete category (Admin)

### Bookings

- `POST /api/bookings` - Create booking (Customer)
- `GET /api/bookings` - List user's bookings (Customer)
- `GET /api/bookings/provider` - List provider's bookings (Provider)
- `GET /api/bookings/:id` - Get booking details
- `PATCH /api/bookings/:id` - Update booking status (Provider/Admin)
- `DELETE /api/bookings/:id` - Cancel booking

### Availability

- `POST /api/availability` - Create availability (Provider)
- `GET /api/availability/:serviceId` - Get available slots (Public)
- `GET /api/availability/provider/:providerId` - Get provider schedule
- `PATCH /api/availability/:id` - Update availability (Provider)
- `DELETE /api/availability/:id` - Delete availability (Provider)

### Blocked Dates

- `POST /api/blocked-dates` - Create blocked date (Provider)
- `GET /api/blocked-dates/provider/:providerId` - Get provider's blocked dates
- `DELETE /api/blocked-dates/:id` - Delete blocked date (Provider)

### Payments

- `POST /api/payments/intent` - Create payment intent (Customer)
- `GET /api/payments/:bookingId` - Get payment details
- `POST /api/payments/:bookingId/refund` - Refund payment (Provider/Admin)
- `POST /api/payments/webhook` - Handle payment webhooks (Public)

## Authentication

### Login Flow

1. **Register**

   ```bash
   curl -X POST http://localhost:3000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "email": "user@example.com",
       "password": "password123",
       "firstName": "John",
       "lastName": "Doe"
     }'
   ```

2. **Login**

   ```bash
   curl -X POST http://localhost:3000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{
       "email": "user@example.com",
       "password": "password123"
     }'
   ```

3. **Use Access Token**

   ```bash
   curl -X GET http://localhost:3000/api/users/profile \
     -H "Authorization: Bearer <access_token>"
   ```

4. **Refresh Token**
   ```bash
   curl -X POST http://localhost:3000/api/auth/refresh \
     -H "Content-Type: application/json" \
     -d '{"refreshToken": "<refresh_token>"}'
   ```

## Testing

### Run All Tests

```bash
npm test
```

### Test Coverage

```bash
npm test:cov
```

### Available Test Suites (87 tests total)

- AuthService (17 tests)
- BookingsService (22 tests)
- UsersService (18 tests)
- ServicesService (15 tests)
- AvailabilityService (11 tests)
- PaymentsService (4 tests)

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/booking_db?schema=public"

# JWT Configuration
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="your-refresh-token-secret-change-in-production"
JWT_REFRESH_EXPIRES_IN="7d"

# Application
PORT=3000
NODE_ENV=development

# Email Configuration (SMTP)
SMTP_HOST="smtp.example.com"
SMTP_PORT=587
SMTP_USER="your-email@example.com"
SMTP_PASS="your-email-password"
SMTP_FROM="noreply@bookingsystem.com"

# Payment Configuration (Stripe)
STRIPE_SECRET_KEY="sk_test_your_stripe_secret_key"
STRIPE_WEBHOOK_SECRET="whsec_your_webhook_secret"

# Frontend URL (for email links)
FRONTEND_URL="http://localhost:3001"
```

## Database Schema

### Users Table

- id (UUID)
- email (unique)
- password (hashed with bcrypt)
- firstName, lastName
- role (ADMIN, PROVIDER, CUSTOMER)
- isActive (boolean)
- passwordResetToken, passwordResetExpires
- createdAt, updatedAt

### Services Table

- id (UUID)
- name, description
- duration (in minutes)
- price (decimal)
- capacity (concurrent bookings allowed)
- isActive (boolean)
- categoryId (foreign key)
- providerId (foreign key)

### Bookings Table

- id (UUID)
- userId (foreign key)
- serviceId (foreign key)
- startTime, endTime (datetime)
- status (PENDING, CONFIRMED, COMPLETED, CANCELLED)
- totalPrice (decimal)
- notes (optional)
- isRecurring (boolean)
- recurringGroupId (UUID for grouped recurring bookings)

### Availability Table

- id (UUID)
- providerId (foreign key)
- dayOfWeek (enum: MONDAY-SUNDAY)
- startTime, endTime (HH:mm format)
- isRecurring (boolean)

### BlockedDate Table

- id (UUID)
- providerId (foreign key)
- date (date only)
- reason (optional)

### Payment Table

- id (UUID)
- bookingId (unique foreign key)
- amount (decimal)
- status (PENDING, COMPLETED, FAILED, REFUNDED)
- paymentMethod, transactionId
- refundAmount, refundReason
- createdAt, updatedAt

## Troubleshooting

### Database Connection Issues

If you get connection errors:

1. Check if PostgreSQL is running:

   ```bash
   docker compose ps
   ```

2. Check PostgreSQL logs:

   ```bash
   docker compose logs postgres
   ```

3. Verify connection string in `.env`:
   ```bash
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/booking_db?schema=public"
   ```

### Prisma Client Issues

If you see "Prisma Client not found" errors:

```bash
npm run prisma:generate
```

### Port Already in Use

If port 3000 is already in use, change it in `.env`:

```env
PORT=3001
```

### Database Reset

To completely reset the database (⚠️ deletes all data):

```bash
npm run db:reset
```

Then reseed:

```bash
npm run prisma:seed
```

## Production Deployment

### Build for Production

```bash
npm run build
npm run start:prod
```

### Environment Configuration

Update `.env` with production values:

- Change JWT secrets to strong random values
- Configure real SMTP server for emails
- Set FRONTEND_URL to your domain
- Update Stripe keys for production

### Database Migration

For production, use migrations instead of `db push`:

```bash
npm run prisma:migrate:prod
```

### Docker Deployment

The application can be containerized:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --prod
COPY dist ./dist
EXPOSE 3000
CMD ["npm", "start:prod"]
```

## Contributing

- All code should be formatted with Prettier: `npm run format`
- All code should pass linting: `npm run lint`
- All tests should pass: `npm test`

## Support

For issues or questions, refer to:

- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
