# Booking API

A comprehensive booking backend system built with NestJS, TypeScript, Prisma, and PostgreSQL. This API provides a complete solution for managing appointments, services, providers, and customers.

## Features

- **Authentication & Authorization**: JWT-based auth with refresh tokens, role-based access control (Admin, Provider, Customer)
- **User Management**: User registration, profile management, password reset
- **Service Catalog**: Categories and bookable services with customizable duration and pricing
- **Booking System**: Create, update, cancel bookings with double-booking prevention and recurring booking support
- **Availability Management**: Provider schedules, blocked dates, and available time slot calculation
- **Payment Integration**: Payment intents, webhooks, and refunds (Stripe-compatible structure)
- **Email Notifications**: Booking confirmations, reminders, and password reset emails via Handlebars templates
- **Rate Limiting**: Built-in throttling protection

## Tech Stack

- **Framework**: NestJS 11
- **Language**: TypeScript (strict mode)
- **Database**: PostgreSQL with Prisma 7 ORM
- **Authentication**: Passport.js with JWT
- **Validation**: class-validator & class-transformer
- **Email**: Nodemailer with Handlebars templates

## Prerequisites

- Node.js 18+ (tested with Node.js 22)
- PostgreSQL 14+
- npm or yarn

## Installation

1. **Clone the repository**:
   ```bash
   cd booking
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Generate Prisma client**:
   ```bash
   npm run prisma:generate
   ```

5. **Run database migrations**:
   ```bash
   npm run prisma:migrate
   ```

6. **Seed the database** (optional):
   ```bash
   npm run prisma:seed
   ```

7. **Start the development server**:
   ```bash
   npm run start:dev
   ```

The API will be available at `http://localhost:3000/api`.

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/booking_db?schema=public` |
| `JWT_SECRET` | Secret key for JWT access tokens | `your-super-secret-jwt-key` |
| `JWT_EXPIRES_IN` | Access token expiration | `15m` |
| `JWT_REFRESH_SECRET` | Secret key for refresh tokens | `your-refresh-token-secret` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiration | `7d` |
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |
| `SMTP_HOST` | SMTP server hostname | `smtp.example.com` |
| `SMTP_PORT` | SMTP server port | `587` |
| `SMTP_USER` | SMTP username | `your-email@example.com` |
| `SMTP_PASS` | SMTP password | `your-email-password` |
| `SMTP_FROM` | Default sender email | `noreply@bookingsystem.com` |
| `STRIPE_SECRET_KEY` | Stripe secret API key | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | `whsec_...` |
| `FRONTEND_URL` | Frontend URL for email links | `http://localhost:3001` |

## API Endpoints

All endpoints are prefixed with `/api`.

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/register` | Register a new user | Public |
| POST | `/auth/login` | Login and get tokens | Public |
| POST | `/auth/refresh` | Refresh access token | Refresh Token |
| POST | `/auth/forgot-password` | Request password reset | Public |
| POST | `/auth/reset-password` | Reset password with token | Public |

### Users

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/users/profile` | Get current user profile | User |
| PATCH | `/users/profile` | Update current user profile | User |
| PATCH | `/users/password` | Change password | User |
| GET | `/users` | List all users (paginated) | Admin |
| GET | `/users/:id` | Get user by ID | Admin |
| PATCH | `/users/:id` | Update user | Admin |
| DELETE | `/users/:id` | Delete user | Admin |

### Categories

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/categories` | List all categories | Public |
| GET | `/categories/:id` | Get category by ID | Public |
| POST | `/categories` | Create category | Admin |
| PATCH | `/categories/:id` | Update category | Admin |
| DELETE | `/categories/:id` | Delete category | Admin |

### Services

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/services` | List all services (with filters) | Public |
| GET | `/services/:id` | Get service by ID | Public |
| POST | `/services` | Create service | Provider/Admin |
| PATCH | `/services/:id` | Update service | Provider/Admin |
| DELETE | `/services/:id` | Delete service | Provider/Admin |

**Query Parameters for GET `/services`**:
- `categoryId` - Filter by category
- `providerId` - Filter by provider
- `minPrice` / `maxPrice` - Price range filter
- `skip` / `take` - Pagination

### Bookings

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/bookings` | List user's bookings | User |
| GET | `/bookings/provider` | List provider's bookings | Provider/Admin |
| GET | `/bookings/:id` | Get booking by ID | User |
| POST | `/bookings` | Create booking | User |
| PATCH | `/bookings/:id` | Update booking | User |
| DELETE | `/bookings/:id` | Cancel booking | User |

**Create Booking Request Body**:
```json
{
  "serviceId": "uuid",
  "startTime": "2025-01-20T10:00:00Z",
  "notes": "Optional notes",
  "isRecurring": false,
  "recurrencePattern": "WEEKLY",
  "recurrenceCount": 4
}
```

### Availability

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/availability/:serviceId` | Get available time slots | Public |
| GET | `/availability/provider/:providerId` | Get provider's schedule | User |
| POST | `/availability` | Create availability slot | Provider/Admin |
| PATCH | `/availability/:id` | Update availability | Provider/Admin |
| DELETE | `/availability/:id` | Delete availability | Provider/Admin |

**Query Parameters for GET `/availability/:serviceId`**:
- `date` - Specific date (YYYY-MM-DD)
- `startDate` / `endDate` - Date range

### Blocked Dates

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/blocked-dates/provider/:providerId` | List provider's blocked dates | User |
| POST | `/blocked-dates` | Create blocked date | Provider/Admin |
| DELETE | `/blocked-dates/:id` | Delete blocked date | Provider/Admin |

### Payments

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/payments/intent` | Create payment intent | User |
| GET | `/payments/:bookingId` | Get payment for booking | User |
| POST | `/payments/:bookingId/refund` | Refund payment | Provider/Admin |
| POST | `/payments/webhook` | Stripe webhook handler | Public |

## Database Schema

### Models

- **User**: Stores user accounts with roles (ADMIN, PROVIDER, CUSTOMER)
- **Category**: Service categories for organization
- **Service**: Bookable services with duration, price, and capacity
- **Booking**: Customer bookings with status tracking
- **Availability**: Provider weekly schedules
- **BlockedDate**: Provider vacation/unavailable dates
- **Payment**: Payment records linked to bookings

### Enums

- **Role**: `ADMIN`, `PROVIDER`, `CUSTOMER`
- **BookingStatus**: `PENDING`, `CONFIRMED`, `CANCELLED`, `COMPLETED`, `NO_SHOW`
- **PaymentStatus**: `PENDING`, `COMPLETED`, `FAILED`, `REFUNDED`
- **DayOfWeek**: `MONDAY` through `SUNDAY`

## Scripts

| Script | Description |
|--------|-------------|
| `npm run start:dev` | Start development server with hot reload |
| `npm run start:prod` | Start production server |
| `npm run build` | Build the application |
| `npm run lint` | Run ESLint |
| `npm run test` | Run unit tests |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run database migrations |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run prisma:seed` | Seed the database |
| `npm run db:reset` | Reset and reseed database |

## Default Seed Data

When running `npm run prisma:seed`, the following test accounts are created:

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | admin123 | Admin |
| provider@example.com | provider123 | Provider |
| customer@example.com | customer123 | Customer |

Sample categories, services, and provider availability are also created.

## Authentication Flow

1. **Register**: POST `/api/auth/register` with email, password, firstName, lastName
2. **Login**: POST `/api/auth/login` with email, password
3. **Use Access Token**: Include in Authorization header: `Bearer <access_token>`
4. **Refresh Token**: POST `/api/auth/refresh` with refresh token to get new access token
5. **Password Reset**: 
   - POST `/api/auth/forgot-password` with email
   - POST `/api/auth/reset-password` with token and new password

## Error Handling

The API uses standard HTTP status codes:

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict (e.g., double booking)
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error

Error responses follow the format:
```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request"
}
```

## Project Structure

```
src/
├── auth/                 # Authentication module
│   ├── dto/             # Auth DTOs
│   ├── guards/          # JWT, Local, Roles guards
│   └── strategies/      # Passport strategies
├── users/               # User management module
├── services/            # Services & Categories module
├── bookings/            # Booking management module
├── availability/        # Availability & blocked dates module
├── payments/            # Payment processing module
├── notifications/       # Email notification module
│   └── templates/       # Handlebars email templates
├── prisma/              # Prisma service
├── common/              # Shared utilities
│   ├── decorators/      # Custom decorators
│   └── filters/         # Exception filters
├── app.module.ts        # Main application module
└── main.ts              # Application entry point

prisma/
├── schema.prisma        # Database schema
└── seed.ts              # Database seeding script
```

## License

UNLICENSED
